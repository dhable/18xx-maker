import Markdown from "@/components/docs/Markdown";

import home from "../../home/home.en.md?raw";

const HomePage = () => (
  <div data-testid="home">
    <Markdown>{home}</Markdown>
  </div>
);

export default HomePage;
