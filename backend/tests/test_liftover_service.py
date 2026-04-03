"""Tests for liftover_service module."""

from unittest.mock import MagicMock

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
