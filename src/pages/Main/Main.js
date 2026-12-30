import React, { useEffect } from "react";
import { Helmet } from "react-helmet";

import {
  Navbar,
  Footer,
  Landing,
  About,
  Skills,
  Education,
  Experience,
  Contacts,
  Projects,
  Talks,
} from "../../components";
import { headerData } from "../../data/headerData";

function Main() {
  // Links from other pages, like "/#projects" on the Energy Code Gap, arrive
  // before the sections exist, so the browser can't scroll to them by itself.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return undefined;
    const scroll = () => document.getElementById(id)?.scrollIntoView();
    scroll();
    window.addEventListener("load", scroll);
    return () => window.removeEventListener("load", scroll);
  }, []);

  return (
    <div>
      <Helmet>
        <title>{headerData.name}</title>
      </Helmet>

      <Navbar />
      <Landing />
      <About />
      <Experience />
      <Projects />
      <Talks />
      <Education />
      <Skills />
      <Contacts />
      <Footer />
    </div>
  );
}

export default Main;
