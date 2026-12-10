# Third-party notices

The repository bundles the following frontend fonts under the SIL Open Font License 1.1. The bundled notices contain the original copyright and licence text. The checksum manifest records the font bytes reviewed.

| Font | Bundled notice |
|---|---|
| Cormorant Garamond | [OFL](sovereign/static/fonts/cormorantgaramond-OFL.txt) |
| Inter | [OFL](sovereign/static/fonts/inter-OFL.txt) |
| IBM Plex Mono | [OFL](sovereign/static/fonts/ibmplexmono-OFL.txt) |

[Font SHA-256 manifest](sovereign/static/fonts/SHA256SUMS)

| Installed separately | Licence and attribution record |
|---|---|
| CPython 3.13.14 and SQLite | PSF licence and embedded third-party notices. SQLite core is public domain. [Python](https://docs.python.org/3/license.html) · [SQLite](https://www.sqlite.org/copyright.html) |
| Flask 3.1.3, Werkzeug 3.1.9, Jinja2 3.1.6, MarkupSafe 3.0.4, Click 8.5.1, ItsDangerous 2.2.0 | BSD-3-Clause. Werkzeug includes additional icon attribution. |
| Blinker 1.9.0 and Waitress 3.0.2 | MIT and Zope Public License 2.1, respectively. |
| Pydantic Evals and its development dependencies | Separate hash lock and [file-level notices](docs/security/evaluation-notices.md). |
| Playwright Core, Edge and optional encoder | Developer-side capture tools installed separately. Playwright Core 1.57.0 uses Apache 2.0. Its Windows FFmpeg build 1011 includes `COPYING.LGPLv2.1`. Edge is separately licensed. |
| Ollama | MIT-licensed service code. The local service and model store are operator-managed. |
| Qwen2.5 3B and EmbeddingGemma | Separate model terms. The verified Qwen artifact is under Qwen Research Licence terms. Review rights for external publication of model-backed assets. [Qwen](https://huggingface.co/Qwen/Qwen2.5-3B-Instruct/blob/main/LICENSE) · [Gemma](https://ai.google.dev/gemma/terms) |

The [Windows wheel lock](docs/architecture/windows-cp313.lock) and [Linux wheel lock](docs/architecture/linux-cp313.lock) identify dependencies. Any future wheel distribution should preserve the upstream notices. Models, model binaries and wheel archives are outside the tracked delivery. The cited commercial and public-program materials are references. [Provenance and release boundary](LICENSING.md)

The preview's marks, icons and dashboard artwork were created for SOVEREIGN. The four preview screenshots contain synthetic app state and original interface artwork. Third-party model responses and recordings stay outside the source preview. [Preview gallery](docs/portfolio/showcase-gallery.md#publication-preview)
