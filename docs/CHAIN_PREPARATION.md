# 小麦基因组 Chain 文件制备指南 (应对超大基因组及极端重复序列策略)

小麦不仅基因组极其巨大（整体 ~15 Gb，单条如 3B 染色体可达 ~830 Mb），更致命的是它包含了 **超过 85% 的转座子和高度重复序列**。
正因如此，即便是按照“染色体 vs 染色体”进行比对，比对软件（如 `minimap2`）在构建种子（Seeding）时，也会因为大量重复序列产生数以亿计的组合，瞬间导致 **内存被打爆 (OOM) 或耗时几个星期甚至卡死跨越不了**。

如果你发现单条染色体比对依然很慢或溢出，请务必使用以下三种“进阶策略”之一：

## 策略一：屏蔽重复序列参数 / K-mer 过滤（最推荐，修改 Minimap2 参数）

直接限制 Minimap2 放弃在全基因组到处都出现的频繁 K-mer。这不仅能巨幅降低内存，更能将速度提上来：

**核心参数调整**：
- `-f 0.0005` 或者 `--mid-occ=1000`：强行扔掉出现频率达到前 0.05% 的极其频繁的 k-mer。
- `-U 500,10000`：更激进地放弃在极高密度的重复区间寻找比对。

```bash
# 增加过滤极高频重复序列 k-mer 的参数，非常适合小麦
minimap2 -c -x asm5 -f 0.0005 --mid-occ 1000 ref2.1_chr3B.fa ref1.1_chr3B.fa > chr3B_filtered.paf
```
*备注：因为是转版本 (Liftover)，这种做法只是放弃了非常难以比对的着丝粒/转座子区域（通常你也无法准确获取这里特定坐标的 Liftover），而几乎 100% 保留了基因区的精确坐标映射。*

## 策略二：输入 Soft-Masked (软屏蔽) 序列库

寻找 IWGSC 或 Ensembl 提供的 **"soft-masked"（也就是以 `_sm.fa` 或者序列中小写字母代表重复）** 或者 **"hard-masked"** 的参考基因组序列。
如果使用了已被 Masked 的序列进行比对，计算量会产生数量级（暴缩百倍）的下降。如果你只有标准的 FASTA 序列，可以先运行 `Red` (Repeat Detector) 工具跑一趟软屏蔽，速度非常快。

## 策略三：将单条染色体“切块” (Chunking & Overlap)

如果你想硬算那些重复序列，且参数压不住内存。最终且最保底的方案，就是将 800+MB 的单条染色体再次分割：把源序列（例如 `ref1.1_chr3B`）按照 `100 Mb` 为一块切碎，切口处容留 `5 Mb` 的重叠(Overlap)以防切断某段基因：

1. 将 `ref1.1_chr3B.fa` 切为 9 块：`chr3B_part1.fa` ... `chr3B_part9.fa`
2. 循环去与完整的 `ref2.1_chr3B.fa` 比对：
   ```bash
   minimap2 -c -x asm5 ref2.1_chr3B.fa chr3B_part1.fa > paf_1.paf
   ```
3. 合并所有的 `paf` 结果，并使用 [transanno](https://github.com/informationsea/transanno)（参考其 “Create chain file from minimap2 result” 流程）转成 `.chain` 文件：
   ```bash
   transanno minimap2chain --output output.chain merged.paf
   ```

## 策略四：改用 WFMASH (针对超大亲本变异开发的工具)

抛弃 `minimap2`。`wfmash` 采用分段并行策略算法，天生就是为了人类泛基因组及植物巨大的复杂多倍体设计的。

```bash
# 安装 wfmash 后，直接比对（会自动分段，严格控制内存且极快）
wfmash ref2.1_chr3B.fa ref1.1_chr3B.fa -m -t 16 > chr3B.paf
```

---
**总结**：针对您反映的 “稍微一跑就卡死溢出” 现象，这是典型的**重复序列海啸**特征。请首选**方案一 (增加 `-f 0.0005` 参数)** 或 **尝试选用 `wfmash`**。这些修改将直接消除内存墙问题。

## 常见问题：是否需要比对两次来生成反向的 chain 文件？

**完全不需要重新比对两次！** 
比对是整个流程中最耗内存、最耗时的一步。你只需要辛苦跑出一次（比如从 v1.1 到 v2.1）生成正向的 `.chain` 文件即可。

对于反向查询（v2.1 到 v1.1），你可以使用 UCSC 官方工具集中的 **`chainSwap`** 命令在 **秒级** 内直接将其翻转过来：

```bash
# 将 Target 和 Query 进行互换，秒出结果
chainSwap v1.1_to_v2.1.chain v2.1_to_v1.1.chain
```

所以，你只需跑一次比对，然后通过此命令生成另一个反向 `chain`。最终将这两个文件放入我们的 `backend/chains/` 目录中，即可在前端实现双向自由 Liftover！
