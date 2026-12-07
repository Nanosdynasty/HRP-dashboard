import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from fetch_coal_dashboard_monthly import grand_total_metrics, seven_number_national_total


def test_new_ministry_seven_value_total_is_not_shifted_to_previous_row():
    page = ("CIL 65.92 70.340 106.70 59.22 18.78 454.64 416.24 9.22\n"
            "74.49 95.35 77.50 ▲ 23.02 539.89 526.99 ▲ 2.45Grand Total\n"
            "Coal Production\n")
    row = grand_total_metrics(page, "Coal Production")
    assert row["current_mt"] == 95.35
    assert row["prior_mt"] == 77.5
    assert row["ytd_current_mt"] == 539.89


def test_inconsistent_total_is_rejected():
    page = "71.23 97.47 80.38 ▲ 99.99 618.94 567.14 ▲ 9.13Grand Total\n Coal Dispatch"
    assert grand_total_metrics(page, "Coal Dispatch") == {}


def test_unlabelled_national_total_precedes_heading():
    page = "55.61 75.37 68.14 ▲ 10.61 444.54 449.49 ▼ 1.10\nMonthly Coal Statistics\n Coal Production"
    assert seven_number_national_total(page)["current_mt"] == 75.37
