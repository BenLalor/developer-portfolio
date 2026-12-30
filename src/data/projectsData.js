import wattlyLogo from "../assets/svg/projects/wattly.svg";
import prescriptiveGraphic from "../assets/svg/projects/prescriptive.svg";
import dataSchemaGraphic from "../assets/svg/projects/data-schema.svg";
import energyCodeGapGraphic from "../assets/svg/projects/energy-code-gap.svg";

export const wattlyUrl = "https://wattlysolutions.com";

export const projectsData = [
  {
    id: 1,
    projectName: "Wattly",
    projectDesc:
      "Title 24 BEM and compliance software for California, covering performance and prescriptive compliance.",
    tags: [],
    code: "",
    demo: wattlyUrl,
    image: wattlyLogo,
    kicker: "Founder",
  },
  {
    id: 4,
    projectName: "Energy Code Gap",
    projectDesc:
      "Interactive county map of how many US homes and commercial buildings would meet their local energy code, built from the public ResStock and ComStock models.",
    tags: [],
    code: "",
    demo: "",
    // Hosted on this site, so it opens in the same tab. Its source is the
    // energy-code-gap repository, in projects/energy-code-gap.
    page: "/energy-code-gap/",
    pageLabel: "Open the map",
    image: energyCodeGapGraphic,
    kicker: "Interactive map",
  },
  {
    id: 2,
    projectName: "Virtual Compliance Assistant",
    projectDesc:
      "Lead an interdisciplinary team of software developers and subject matter experts to build a Title 24 Part 6 form completion tool. It digitized a process that used to be hand-filled paper forms and fragmented tools.",
    tags: [],
    code: "",
    demo: "",
    image: prescriptiveGraphic,
    kicker: "NORESCO",
  },
  {
    id: 3,
    projectName: "Compliance data",
    projectDesc:
      "Develop and maintain data pipelines in AWS used to inform future policy decisions for building energy codes, including a secure API for large-scale building data.",
    tags: [],
    code: "",
    demo: "",
    image: dataSchemaGraphic,
    kicker: "NORESCO",
  },
];
