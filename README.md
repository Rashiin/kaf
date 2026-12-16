# Studio Kaf, a detailing studio you can touch

The car arrives covered in snow foam. Wipe it off with a finger, then tap the panels you want protected and watch the film roll over them. The price and the days add up as you go, and the quote leaves as a tidy WhatsApp message.

English and Persian. Panels, prices, films, colours and the WhatsApp number are in `config.js`. `?for=Studio name&c=0a3d2e&lang=fa` shows it with another studio's name and colour; `cur=GBP` (also EUR, AED, CAD, AUD) changes the currency sign of the sample prices; `?clean` skips the wash.

The foam is a small 3D grid read by the shaders, so any part of the car can be wiped without seams. Where 3D is missing, the price list still works.

## Credits

3D car: [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), © 2024 Darmstadt Graphics Group GmbH, model and textures by Eric Chadwick, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed here: logos removed, meshes simplified, textures compressed, new materials. Built on a public domain model by Unity Fan.

three.js, MIT. Fonts: Rubik, SIL Open Font License.

Portfolio demo. The business, prices and details are fictional. Static files, no build step; serve the folder from any web server.
