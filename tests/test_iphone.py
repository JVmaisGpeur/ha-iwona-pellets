"""Lecture sur iPhone : l'arrivée d'une mesure ne doit ni déplacer la page ni refaire le feu.

Moteur de Safari (WebKit), lancé dans la CI ; ignoré ici si le moteur n'est pas installé.
"""

from __future__ import annotations

import pathlib

import pytest

api = pytest.importorskip("playwright.sync_api")
ICI = pathlib.Path(__file__).resolve().parent
WWW = ICI.parent / "custom_components/iwona_pellets/www"


@pytest.fixture(scope="module")
def page():
    with api.sync_playwright() as p:
        moteur = p.webkit.launch()
        vue = moteur.new_context(**p.devices["iPhone 13"]).new_page()
        vue.set_content((ICI / "page_iphone.html").read_text(encoding="utf-8"))
        vue.add_script_tag(path=str(WWW / "iwona-stove-card.js"), type="module")
        vue.evaluate("pose()")
        yield vue
        moteur.close()


@pytest.mark.parametrize("depart", [150, 400, 99999])
def test_la_page_ne_bouge_pas(page, depart):
    r = page.evaluate(f"lecture({depart})")
    assert not r["errs"] and r["hauteur"] > r["visible"] and r["debut"] > 0, r
    assert r["sauts"] == 0 and r["meme"], r


def test_le_feu_est_centre_sur_la_vitre(page):
    r = page.evaluate("""() => { const f = zone('.fire').getBoundingClientRect(), p = zone('.photo').getBoundingClientRect();
      return [(f.left - p.left) / p.width, (f.right - p.left) / p.width, (f.top - p.top) / p.height, (f.bottom - p.top) / p.height]; }""")
    assert r == pytest.approx([0.229, 0.767, 0.5655, 0.774], abs=0.002)


def test_poele_arrete_sans_flamme_et_mode_pellet(page):
    r = page.evaluate("""async () => {
      const lu = () => ({ ...carte._fire.to }), out = {};
      pose1('sensor.exhaust_temperature', 120);
      pose1('sensor.process_state', 'Arrêt', { code: 0 }); pose1('binary_sensor.flame', 'off'); carte.hass = hass(); out.arret = lu();
      pose1('sensor.process_state', 'Puissance maximale', { code: 9 }); pose1('binary_sensor.flame', 'on');
      pose1('select.fuel_mode', 'pellet'); carte.hass = hass(); out.pellet = lu();
      pose1('sensor.process_state', 'Fonctionnement (bois)', { code: 21 }); carte.hass = hass(); out.bois = lu();
      return out; }""")
    assert r["arret"]["flame"] == 0 and 0 < r["arret"]["heat"] < 0.3
    assert r["pellet"]["flame"] > 0.3 and r["pellet"]["wood"] is False
    assert r["bois"]["wood"] is True


def test_la_carte_remise_dans_la_page_retrouve_son_feu(page):
    r = page.evaluate("""async () => { const b = carte.parentElement; carte.remove(); const sans = carte._fire; b.append(carte); await image();
      return [sans, !!carte._fire, carte.shadowRoot.querySelectorAll('canvas').length, errs.length]; }""")
    assert r == [None, True, 1, 0]


def test_marche_arret_demande_toujours_confirmation(page):
    r = page.evaluate("""() => { appels.length = 0; zone('.pwr').click(); const avant = appels.length, boite = !!zone('.dlg');
      zone('.dlg .yes').click(); return [avant, boite, appels.length, appels[0][1], !!zone('.dlg')]; }""")
    assert r == [0, True, 1, "turn_off", False]
