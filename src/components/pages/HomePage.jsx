import Markdown from "@/components/docs/Markdown";

import home from "../../home/home.en.md?raw";

const HomePage = () => (
  <div data-testid="home">
    <Markdown className="[&_img]:float-right [&_img]:pl-2 [&_img]:pb-3">
      {home}
    </Markdown>
  </div>
);

export default HomePage;
