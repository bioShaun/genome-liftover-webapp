# Chain 加载性能与内存优化方案 (Chain Loading & Memory Optimization)

## 1. 核心痛点 (Core Challenges)
目前项目的核心引擎 `pyliftover` 在解析庞大的 `.chain` 或 `.chain.gz` 文件时，需要进行大量纯 Python 文本解析以及 R-Tree 树形索引构建。这一过程非常耗时（如小麦等大基因组，单次加载时间 >10 秒）。
随着系统接入的物种和 Chain 版本增加，系统将面临两大问题：
1. **内存溢出 (OOM) 风险**：如果不限制并发加载数量，所有的 Chain 文件树结构长驻内存，最终会耗尽服务器的物理内存。
2. **首次请求卡顿惩罚 (Cold Start Penalty)**：当服务重启或由于内存不足导致 Chain 对象被释放时，用户首次请求该物种坐标的等待时间将再次长达 >10 秒，严重破坏了作为交互式 Web 工具的体验。

## 2. 架构优化设计 (Proposed Architecture)

针对上述问题，在**不修改核心算法引擎（依然使用安全稳定的 `pyliftover`）** 的前提下，设计以下三层渐进式优化方案：

### 2.1 引入基于 LRU 的内存淘汰机制 (LRU In-Memory Caching)
为了避免无限加载压垮内存，必须对激活状态的 Chain 对象进行总量控制。
- **机制**：将 `ChainManager` 中的简单字典 `_cache` 替换为带有最大容量和驱逐策略的 `LRUCache`（例如使用 `cachetools` 库）。
- **配置**：提供 `MAX_ACTIVE_CHAINS=5` 的环境变量，代表系统同一时刻只维持最多 5 个解析好的坐标映射实例。
- **效果**：防范了内存泄露和 OOM，确保服务在并发压力下的稳定性。

### 2.2 引入本地二进制预编译缓存 (Disk Pickle Caching)
当一个 Chain 从未被访问或刚被 LRU 挤出内存时，我们需要一种手段能在一两秒内将其恢复。
- **机制**：在原 `.chain.gz` 首次经历过耗时的全量文本解析并实例化为 `LiftOver` 对象后，利用 Python 原生的 `pickle` 序列化机制，将该对象直接 Dumping 到磁盘为二进制格式 `.pkl` 文件（如 `chains/.cache/wheat_v1_v2.pkl`）。
- **读取逻辑**：下次由于缓存淘汰重新加载该配置时，`ChainManager` 首先侦测该 `.pkl` 文件。由于反序列化直接还原对象树状结构，跳过了数以百万计的字符串解析，恢复进内存的时间将从 10秒 锐减至 0.5秒 以内。
- **效果**：在没有增加复杂外部依赖（如 Redis）的情况下，把冷启动惩罚缩短到了用户可接受的 Web 请求时间范围之内。

### 2.3 离线异步预热脚本 (Offline Pre-computation CLI)
为了追求极致的丝滑体验，做到“连第一位访问的用户的 10 秒都不用等”。
- **机制**：在后端的 `app/` 目录下提供一个独立的 CLI 脚本 `precompute_chains.py`。
- **场景**：当管理员向系统添加了几十个新的 `.chain.gz` 文件时，无需重启服务，直接在后台执行此脚本。
- **执行**：脚本会采用多进程静默解析所有链文件并生成 `.pkl` 缓存在磁盘。
- **效果**：当用户的 Web 请求到达 FastAPI 服务时，命中磁盘二进制缓存，直接实现极速加载，彻底消除全链路的首请求卡顿。

## 3. 下一步实施建议 (Implementation Steps)
本报告仅作为技术方案规划。一旦确认执行，接下来的开发路线为：
1. 在 `backend/requirements.txt` 中添加 `cachetools` 依赖。
2. 重构 `backend/app/chain_manager.py`，实现“LRU + Pickle”的层叠缓存加载流。
3. 新增 `backend/app/precompute_chains.py` 工具。
4. 补充相关自动化测试，确保缓存读写的健壮性。

---

## 4. ⚠️ 实测数据与方案修正 (Benchmark & Revised Plan)

### 4.1 Pickle 方案实测结论：不可行

以小麦 `IWGSC1.1_to_IWGSC2.1.chain.gz`（11.3 MB）为测试对象，实际基准测试结果如下：

| 指标 | 原始 .chain.gz 解析 | Pickle 反序列化 |
|------|---------------------|-----------------|
| 文件大小 | 11.3 MB | **279.9 MB（膨胀 25 倍）** |
| 加载时间 | 21.5s | **63.2s（慢 3 倍）** |

**结论**：`pyliftover` 的内部数据结构（嵌套 IntervalTree）序列化后体积极大，`pickle` 反序列化比原始文本解析更慢。方案 2.2（Pickle 磁盘缓存）和方案 2.3（预热脚本）的核心前提不成立，应当废弃。

### 4.2 根因分析

性能瓶颈的本质不在于缓存策略，而在于 `pyliftover` 本身是纯 Python 实现，文本解析和树构建全部在 Python 解释器中完成，对大基因组天然不适用。

### 4.3 推荐方案：替换引擎为 `liftover`（C++ 实现）

[`jeremymcrae/liftover`](https://github.com/jeremymcrae/liftover) 是 `pyliftover` 的 C++/Cython 重写，API 兼容，同样使用 `.chain.gz` 文件，无需任何数据格式转换。

实测对比（同一 chain 文件，同一机器）：

| 指标 | pyliftover（纯 Python） | liftover（C++ 实现） | 提升 |
|------|--------------------------|----------------------|------|
| Chain 加载时间 | 19.61s | **1.24s** | **15.8x** |
| 1000 次坐标转换 | 5.2ms | **0.3ms** | **15.2x** |

仅需 `pip install liftover` + 修改约 20 行 import 代码，即可将加载时间从 20 秒压缩到 1 秒，无需引入 Pickle、LRU 或预热脚本等额外复杂度。

### 4.4 修订后的实施计划

**第一步：替换引擎（核心，解决 95% 的问题）**
1. `requirements.txt` 中将 `pyliftover>=0.4` 替换为 `liftover>=1.3`
2. 修改 `chain_manager.py`：`from liftover import ChainFile`，用 `ChainFile(path)` 替代 `LiftOver(path)`
3. 修改 `liftover_service.py`：`convert_coordinate` 返回值格式微调（C++ 版不返回第四个 score 字段）
4. 更新测试

**第二步：LRU 内存淘汰（可选，仅在物种极多时需要）**
- 引擎替换后，单个 chain 加载仅需 1 秒，冷启动惩罚已在可接受范围
- 如果物种/版本组合超过 20+，仍建议引入 `cachetools.LRUCache` 限制常驻内存
- `MAX_ACTIVE_CHAINS` 可适当放大到 10-20（因 C++ 实现内存占用更小）

**第三步：前端加载体验优化（可选）**
- 后端 `/api/v1/assemblies` 响应中附带每个 pair 的缓存状态（`cached: true/false`）
- 前端对未缓存的 pair 显示"首次加载可能需要几秒"的提示