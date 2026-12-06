"""Regresné skúšky mapovania doslovných chýb servera."""

import ast
import runpy
from pathlib import Path


def test_chybove_literaly_a_vnorene_spravy_poli():
    """Jednoslovné texty aj vnorené správy zostanú priradené k správnemu poľu."""
    cesta = Path(__file__).resolve().parents[1] / "karty" / "K75_sken_oblast5.py"
    skener = runpy.run_path(str(cesta))["Skener"]("priklad.py")
    skener.visit(ast.parse("""
Response({"error": "cannot_block_self", "detail": "Invalid", "reason": "denied", "message": "Stop"}, status=400)
ValidationError({"captcha_token": [_("CAPTCHA je povinná."), ("Required", ["Retry"])], "email": "Invalid"})
ValidationError(["Error", ("Next", "")], code="invalid")
"""))
    assert [(r["pole"], r["text"], r["kod"]) for r in skener.nalezy] == [
        (None, "cannot_block_self", False), (None, "Stop", False),
        (None, "Invalid", False), (None, "denied", False),
        ("captcha_token", "CAPTCHA je povinná.", False), ("captcha_token", "Required", False),
        ("captcha_token", "Retry", False), ("email", "Invalid", False),
        (None, "Error", True), (None, "Next", True),
    ]
