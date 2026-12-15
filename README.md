# Runyi Yang’s academic homepage

Runyi Yang is a PhD candidate at INSAIT and TU Darmstadt working on physical AI, spatial intelligence and robotics.

## Local preview

The site uses static HTML, CSS and JavaScript. From the repository root, start an HTTP server that supports byte ranges so that the video player can seek to individual frames. With Node.js installed, one option is

```sh
npx serve . --listen tcp://127.0.0.1:8734
```

Open the [homepage](http://127.0.0.1:8734/) or [demo viewer](http://127.0.0.1:8734/projects/). The viewer uses URL fragments for individual clips, including [GaussianDiT scene completion](http://127.0.0.1:8734/projects/#gaussiandit/completion).

## Editing the site

- [index.html](index.html) contains the biography, featured projects, research tree, news and selected publications. The full bibliography lives on Google Scholar.
- [home.js](assets/js/home.js) handles navigation, theme and preview playback. [research-overview.js](assets/js/research-overview.js) draws the connections between HTML links as the tree resizes.
- [studio.js](assets/js/studio.js) renders an illustrative point cloud using WebGL 2. A static image provides the fallback. The room is an original illustration for the homepage. In [Physical view](http://127.0.0.1:8734/#physical) the same ball drops 1.5 m onto three surfaces under gravity. The coefficients of restitution are illustrative values for this demo.
- [projects/index.html](projects/index.html) and [viewer.js](assets/js/viewer.js) define the project tabs and their clips. Keep the two in the same order. Each clip needs a video, a matching poster (WebP by default, JPEG for EvidenceThinker), its encoded frame rate and a caption.
- Standalone project sites include [CityLoc](projects/cityloc/), [SUNDAE](projects/SUNDAE/), [SceneSplat++](projects/scenesplatpp/), [ExDA](projects/exda/exda.html) and [PhiRIE](projects/PhiRIE/).

## Media and credits

The demos use research footage from [SceneSplat](https://unique1i.github.io/SceneSplat_webpage/), [Chorus](https://gaussianworld.github.io/Chorus/), [GaussianDiT](https://gaussiandit.github.io/), [Thinking with Spatial Evidence](https://insait-institute.github.io/EvidenceThinker/) and [PhiRIE](projects/PhiRIE/). The comparison view crops both halves of each synchronized GaussianDiT completion frame. The project teams retain the rights to their media.

[Inter](assets/home/Inter-OFL.txt), [Phosphor](assets/home/Phosphor-LICENSE.txt) and [Simple Icons](https://simpleicons.org/) are served locally.

## Contact

- **Email**: runyi.yang@insait.ai
- **Website**: [runyiyang.github.io](https://runyiyang.github.io)
- **GitHub**: [@runyiyang](https://github.com/runyiyang)
- **Google Scholar**: [Runyi Yang](https://scholar.google.com/citations?user=l5PcSqwAAAAJ&hl=en)

## License

This website template is adapted from [Jon Barron's awesome website](https://jonbarron.info/) and is licensed under a [Creative Commons Attribution-ShareAlike 4.0 International License](http://creativecommons.org/licenses/by-sa/4.0/).
