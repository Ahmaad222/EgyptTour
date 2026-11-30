# Image attribution and usage

Image assets are stored locally under `public/images/egypt/` so the public pages do not depend on third-party image hosts at runtime.

| Local file | Depicts | Creator / source | License / notes |
|---|---|---|---|
| `giza-hero.webp`, `giza.webp` | Illustrative panoramic view of the Giza pyramids | Generated specifically for the Egypt Tour prototype | AI-generated illustrative visual; not a documentary photograph. |
| `luxor.webp` | Luxor Temple columns | Mohamedzaka22, [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Luxor_temple_%26_the_nile.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Cropped, tone-adjusted, resized and converted to WebP. |
| `aswan.webp` | Aswan viewed from the Nile | سها القاضي, [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Aswan_from_the_Nile.jpg) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Tone-adjusted, resized and converted to WebP. Attribution is included as a courtesy. |
| `abu-simbel.webp` | Great Temple of Abu Simbel | Benjamin Inbar, [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Abu_Simbel_Great_Temple.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Tone-adjusted, resized and converted to WebP. |
| `cairo.webp` | Muhammad Ali Mosque at Cairo Citadel | Weloow, [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Cairo_Citadel-Cairo.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Tone-adjusted, resized and converted to WebP. |

The Creative Commons attribution/share-alike terms for modified Wikimedia images remain applicable. Their source pages and license links are retained above. The generated Giza illustration is not presented as a guide portrait or as evidence of a specific tour.

## Image matching policy

- A destination, tour, or broad location receives a local image only when its name/city can be matched with reasonable confidence.
- Unknown places use a neutral Egypt Tour placeholder instead of reusing an unrelated location photograph.
- Guide cards use initials because guide document photos are stored in private document storage and are not public image URLs. No stock or destination photo is presented as an actual guide portrait.

## Phase 2 site-specific illustration library

The following six images were generated for the Egypt Tour interface and then cropped from a single six-panel editorial illustration sheet. They are **AI-generated illustrative visuals, not documentary photographs of the archaeological sites**. They are used as clearly disclosed editorial artwork until licensed location photography can be added.

| Local file | Illustrates | Creator / source | License / notes |
|---|---|---|---|
| `sites/valley-of-the-kings.webp` | Valley of the Kings landscape / tomb entrance | Generated for Egypt Tour | AI-generated illustration; not a documentary photograph. |
| `sites/karnak-temple.webp` | Karnak-style monumental columns | Generated for Egypt Tour | AI-generated illustration; not a documentary photograph. |
| `sites/hatshepsut-temple.webp` | Terraced mortuary temple | Generated for Egypt Tour | AI-generated illustration; not a documentary photograph. |
| `sites/edfu-temple.webp` | Edfu-style pylon and falcon imagery | Generated for Egypt Tour | AI-generated illustration; not a documentary photograph. |
| `sites/kom-ombo-temple.webp` | Kom Ombo-style double temple entrance | Generated for Egypt Tour | AI-generated illustration; not a documentary photograph. |
| `sites/dendera-temple.webp` | Hathor-headed columns and decorated ceiling | Generated for Egypt Tour | AI-generated illustration; not a documentary photograph. |

The destination matcher uses exact destination slugs and returns a neutral fallback for genuinely unknown landmarks. It does not assign the Luxor Temple image to Valley of the Kings, Karnak, Hatshepsut, Edfu, Kom Ombo, Dendera or Abydos. The former fallback entries for Philae Temple, Nubian Village, Grand Egyptian Museum, Khan el-Khalili, Saqqara and Abydos now each have their own local illustrative asset, documented below.

## Additional Phase 2 destination coverage (v2.4.1)

The image matcher now has a dedicated local visual for every seeded destination and a separate itinerary-aware matcher for seeded tour cards. The following six missing destination visuals were added to the local library:

| Local file | Illustrates | Creator / source | License / notes |
|---|---|---|---|
| `sites/grand-egyptian-museum.webp` | Grand Egyptian Museum exterior | Generated for Egypt Tour | AI-generated editorial illustration; not a documentary photograph. |
| `sites/khan-el-khalili.webp` | Khan el-Khalili market lane | Generated for Egypt Tour | AI-generated editorial illustration; not a documentary photograph. |
| `sites/saqqara-memphis.webp` | Step Pyramid at Saqqara | Generated for Egypt Tour | AI-generated editorial illustration; not a documentary photograph. |
| `sites/philae-temple.webp` | Philae Temple in an island / river setting | Generated for Egypt Tour | AI-generated editorial illustration; not a documentary photograph. |
| `sites/nubian-village.webp` | Colourful Nubian riverside houses | Generated for Egypt Tour | AI-generated editorial illustration; not a documentary photograph. |
| `sites/abydos-temple.webp` | Ancient temple court inspired by Abydos | Generated for Egypt Tour | AI-generated editorial illustration; not a documentary photograph. |

The brochure galleries for Grand Egyptian Museum, Khan el-Khalili, Saqqara & Memphis, Philae Temple, Nubian Village and Abydos Temple now use their own local images rather than an empty gallery. The generated assets are illustrative and must not be described as on-location documentary photography.

Tour cards now select images from itinerary terms (for example, West Bank, Philae, Nubian, Edfu, Kom Ombo, Dendera, felucca and Nile cruise) and use a city-level contextual image only when a tour has no more specific landmark clue. Unknown destination landmarks still do not inherit an unrelated place photograph.
