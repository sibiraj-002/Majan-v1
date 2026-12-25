# Majan Printing & Packaging: homepage redesign

Open `index.html` in a browser. There is nothing to install or build.

## What is where

| Path | Contents |
|---|---|
| `index.html` | The complete homepage |
| `about.html` | Placeholder, with the planned sections listed in a comment |
| `css/style.css` | Design tokens first, then components and sections |
| `js/main.js` | All interactions, plain JavaScript |
| `assets/images/` | 3D-rendered packaging images made for this proposal |
| `assets/images/process/` | 120 frames of the folding-carton animation |
| `assets/icons/`, `assets/fonts/` | Lucide icons; Manrope and Inter from Google Fonts, stored locally |

## Brand settings

All colours are defined once at the top of `css/style.css`.

| Use | Value |
|---|---|
| Red, green, charcoal | `#E52E3A`, `#009846`, `#252122` |
| Backgrounds | `#080808`, `#111111`, cards `#1A1819` |
| Text, borders | `#FFFFFF`, `#A5A5A5`, `#303030` |

The logo is a vector version drawn from Majan's 223 x 101 px `FooterNewLogo.png`: `majan-logo-dark-bg.svg` for dark backgrounds, `majan-logo-light-bg.svg` for light ones. The company line is set in Kumbh Sans, the closest match to the original lettering. The third slab is brand charcoal, so keep the logo on `#111111` or darker, or on white.

## Type and process section

Heading and text sizes are the `--h-*` and `--text*` values at the top of `css/style.css`. In the process section, `--t` sets the speed of the text and marker and `.js .process { height: 430vh }` sets how long the pinned scroll lasts.

## Before this goes live

1. **Files from majan.com.** The factory photos, client logos and film load from the current site. Run `sh save-majan-photos.sh` once to store them locally. Until then, each one has a built-in image or name that shows first, so nothing is ever blank.
2. **Logo.** If Majan has its own vector artwork, replace the two SVG files with it.
3. **Quote form.** It opens the visitor's email app with a prepared message to info@majan.ae. Connect it to a form service or CRM to receive enquiries directly.
4. **Search engines.** Both pages carry `noindex` because this is a proposal. Remove that tag at launch.
5. **Product links** open the matching categories on the current majan.com.
