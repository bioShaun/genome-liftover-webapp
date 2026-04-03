"""Tests for chain_manager module."""

from app.chain_manager import CHAIN_FILENAME_PATTERN, AssemblyKey


class TestChainFilenamePattern:
    """Tests for CHAIN_FILENAME_PATTERN regex."""

    def test_matches_standard_chain_gz(self):
        m = CHAIN_FILENAME_PATTERN.match("AGPv3_to_B73_RefGen_v4.chain.gz")
        assert m is not None
        assert m.group(1) == "AGPv3"
        assert m.group(2) == "B73_RefGen_v4"

    def test_matches_complex_source_name(self):
        m = CHAIN_FILENAME_PATTERN.match(
            "Zm-B73-REFERENCE-NAM-5.0_to_B73_RefGen_v4.chain.gz"
        )
        assert m is not None
        assert m.group(1) == "Zm-B73-REFERENCE-NAM-5.0"
        assert m.group(2) == "B73_RefGen_v4"

    def test_matches_uncompressed_chain(self):
        m = CHAIN_FILENAME_PATTERN.match("source_to_target.chain")
        assert m is not None
        assert m.group(1) == "source"
        assert m.group(2) == "target"

    def test_rejects_random_txt(self):
        assert CHAIN_FILENAME_PATTERN.match("random.txt") is None

    def test_rejects_no_to_keyword(self):
        assert CHAIN_FILENAME_PATTERN.match("no_to_here.gz") is None

    def test_rejects_directory_name(self):
        assert CHAIN_FILENAME_PATTERN.match("maize") is None


class TestAssemblyKey:
    """Tests for AssemblyKey dataclass."""

    def test_equality(self):
        a = AssemblyKey(species="maize", source="v4", target="v3")
        b = AssemblyKey(species="maize", source="v4", target="v3")
        assert a == b

    def test_inequality(self):
        a = AssemblyKey(species="maize", source="v4", target="v3")
        b = AssemblyKey(species="rice", source="v4", target="v3")
        assert a != b

    def test_hashable_and_usable_as_dict_key(self):
        a = AssemblyKey(species="maize", source="v4", target="v3")
        b = AssemblyKey(species="maize", source="v4", target="v3")
        d = {a: "chain_file"}
        assert d[b] == "chain_file"

    def test_hash_differs_for_different_keys(self):
        a = AssemblyKey(species="maize", source="v4", target="v3")
        b = AssemblyKey(species="maize", source="v3", target="v4")
        assert hash(a) != hash(b)
