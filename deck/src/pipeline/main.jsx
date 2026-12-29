import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/barlow-semi-condensed/latin-500.css";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "../shared/fonts.css";
import "../shared/styles.css";
import "@theme";
import App from "../shared/App.jsx";
import { SLIDES } from "./slides.jsx";
import NOTES from "./notes.json";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App slides={SLIDES} notes={NOTES} title="EEG and fMRI" sub="From EEG to band power" />
  </StrictMode>,
);
