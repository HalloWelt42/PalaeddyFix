---
title: Alpha-Kanal
subtitle: Transparenz im Bild
wikipedia: https://de.wikipedia.org/wiki/Alphakanal
---

PNG- und WEBP-Bilder können einen Alpha-Kanal enthalten: einen zusätzlichen Wert pro Pixel, der angibt, wie durchsichtig dieses Pixel ist. `0` bedeutet vollständig unsichtbar, `255` vollständig deckend.

## In PaläddyFix

- **Ignorieren:** voll-transparente Pixel (Alpha unter 3 %) werden übersprungen, alle anderen Pixel gehen mit ihrem reinen RGB-Wert in die Analyse ein - der Alpha-Kanal wird verworfen. Saubere Paletten für Icons mit Rand, ohne dass halbtransparente Pixel abgedunkelt erscheinen.
- **Als Faktor:** voll-transparente Pixel werden übersprungen, halbtransparente werden mit ihrem Alpha-Anteil multipliziert (Premultiplied RGB). Ein halb-transparentes Blau wird so als dunkleres Blau gezählt - passender für Fotos mit weichen Kanten oder Kompositions-Vorschau auf schwarzem Hintergrund.
- **Mitführen:** wie Ignorieren, aber der Alpha-Wert bleibt zusätzlich pro Paletten-Farbe erhalten. Über den **α**-Schalter in der Format-Leiste wird beim Kopieren und in den Exporten `rgba()`, `#rrggbbaa`, `hsla()` bzw. `oklch(... / a)` ausgegeben. Für Design-Tokens und CSS-Variablen, bei denen Transparenz Teil der Palette ist.

Der α-Schalter neben HEX/RGB/HSL/OKLCH/NAMED entscheidet, ob beim Kopieren der Alpha-Wert mitgeschrieben wird - unabhängig vom oben gewählten Analyse-Modus.
