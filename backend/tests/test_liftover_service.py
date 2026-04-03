"""Tests for liftover_service module."""

from unittest.mock import MagicMock, call

from app.liftover_service import convert_coordinate
from app.models import CoordinateInput, LiftoverResultItem


class TestConvertCoordinateNoChain:
    """Tests when no chain file is available."""

    def test_returns_failure_when_no_chain(self):
        mock_cm = MagicMock()
        mock_cm.get_liftover.return_value = None

        coord = CoordinateInput(chrom="chr1", start=1000, end=2000)
        result = convert_coordinate(mock_cm, "maize", "v4", "v3", coord)

        assert result.success is False
        assert result.output is None
        assert "No chain available" in result.error

    def test_error_includes_species_and_assemblies(self):
        mock_cm = MagicMock()
        mock_cm.get_liftover.return_value = None

        coord = CoordinateInput(chrom="chr1", start=0, end=0)
        result = convert_coordinate(mock_cm, "rice", "IRGSP", "MSU7", coord)

        assert "rice" in result.error
        assert "IRGSP" in result.error
        assert "MSU7" in result.error


class TestLiftoverResultItemStructure:
    """Tests for LiftoverResultItem model structure."""

    def test_failure_result_structure(self):
        coord = CoordinateInput(chrom="chr1", start=100, end=200)
        item = LiftoverResultItem(
            input=coord, success=False, error="test error"
        )
        assert item.input == coord
        assert item.success is False
        assert item.output is None
        assert item.error == "test error"

    def test_success_result_structure(self):
        from app.models import CoordinateOutput

        coord = CoordinateInput(chrom="chr1", start=100, end=200)
        out = CoordinateOutput(chrom="chr1", start=150, end=250)
        item = LiftoverResultItem(input=coord, output=out, success=True)

        assert item.success is True
        assert item.output.chrom == "chr1"
        assert item.output.start == 150
        assert item.output.end == 250
        assert item.error is None


class TestConvertCoordinateChromAliases:
    """Tests for chr/non-chr compatibility during conversion."""

    def test_falls_back_to_non_chr_alias(self):
        mock_lo = MagicMock()
        mock_lo.convert_coordinate.side_effect = lambda chrom, pos: {
            ("chr1", 1000): [],
            ("1", 1000): [("1", 1100, "+", None)],
        }.get((chrom, pos), [])

        mock_cm = MagicMock()
        mock_cm.get_liftover.return_value = mock_lo

        coord = CoordinateInput(chrom="chr1", start=1000, end=1000)
        result = convert_coordinate(mock_cm, "maize", "v4", "v3", coord)

        assert result.success is True
        assert result.output.chrom == "1"
        assert result.output.start == 1100
        assert mock_lo.convert_coordinate.call_args_list == [
            call("chr1", 1000),
            call("1", 1000),
        ]

    def test_falls_back_to_chr_alias(self):
        mock_lo = MagicMock()
        mock_lo.convert_coordinate.side_effect = lambda chrom, pos: {
            ("1A", 200): [],
            ("chr1A", 200): [("chr1A", 240, "+", None)],
        }.get((chrom, pos), [])

        mock_cm = MagicMock()
        mock_cm.get_liftover.return_value = mock_lo

        coord = CoordinateInput(chrom="1A", start=200, end=200)
        result = convert_coordinate(mock_cm, "wheat", "v2", "v1", coord)

        assert result.success is True
        assert result.output.chrom == "chr1A"
        assert result.output.start == 240
        assert mock_lo.convert_coordinate.call_args_list == [
            call("1A", 200),
            call("chr1A", 200),
        ]

    def test_range_reuses_resolved_alias_for_end(self):
        mock_lo = MagicMock()
        mock_lo.convert_coordinate.side_effect = lambda chrom, pos: {
            ("chr1", 100): [],
            ("1", 100): [("1", 150, "+", None)],
            ("1", 200): [("1", 260, "+", None)],
        }.get((chrom, pos), [])

        mock_cm = MagicMock()
        mock_cm.get_liftover.return_value = mock_lo

        coord = CoordinateInput(chrom="chr1", start=100, end=200)
        result = convert_coordinate(mock_cm, "maize", "v4", "v3", coord)

        assert result.success is True
        assert result.output.chrom == "1"
        assert result.output.start == 150
        assert result.output.end == 260
        assert mock_lo.convert_coordinate.call_args_list == [
            call("chr1", 100),
            call("1", 100),
            call("1", 200),
        ]

    def test_keeps_original_alias_when_it_already_maps(self):
        mock_lo = MagicMock()
        mock_lo.convert_coordinate.side_effect = lambda chrom, pos: {
            ("chr1", 100): [("chr1", 150, "+", None)],
            ("chr1", 200): [("chr1", 260, "+", None)],
        }.get((chrom, pos), [])

        mock_cm = MagicMock()
        mock_cm.get_liftover.return_value = mock_lo

        coord = CoordinateInput(chrom="chr1", start=100, end=200)
        result = convert_coordinate(mock_cm, "wheat", "v1", "v2", coord)

        assert result.success is True
        assert result.output.chrom == "chr1"
        assert mock_lo.convert_coordinate.call_args_list == [
            call("chr1", 100),
            call("chr1", 200),
        ]
