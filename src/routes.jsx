import Root from "@/components/Root";
import RouteErrorBoundary from "@/components/RouteErrorBoundary";
import App from "@/components/pages/App";
import DocsPage from "@/components/pages/DocsPage";
import HomePage from "@/components/pages/HomePage";
import SettingsPage from "@/components/pages/SettingsPage";
import ChangesPage from "@/components/pages/games/ChangesPage";
import GamePage from "@/components/pages/games/GamePage";
import HistoryPage from "@/components/pages/games/HistoryPage";
import InfoPage from "@/components/pages/games/InfoPage";
import MapPage from "@/components/pages/games/MapPage";
import ProblemsPage from "@/components/pages/games/ProblemsPage";
import LoadGamesPage from "@/components/pages/load/LoadGamesPage";

import { Redirect, Route, Switch } from "@/router";
import capability from "@/util/capability";

// Every page by its path pattern, in the order they are matched. The
// patterns are the single source of truth: the routes below are made from
// them, and the tests list them. A :slug is a game; the layout of the game
// pages wraps the pages of its group.
const topPages = {
  "/": <HomePage />,
  "/app": capability.electron ? <App /> : <Redirect to="/" />,
  "/settings": <SettingsPage />,
};

const gamePages = {
  "/games/:slug": <InfoPage />,
  "/games/:slug/changes": <ChangesPage />,
  "/games/:slug/history": <HistoryPage />,
  "/games/:slug/map": <MapPage />,
  "/games/:slug/problems": <ProblemsPage />,
};

// Every top-level route, in the order they are matched: AppRoutes renders
// this table and routePatterns is made from it. A route with a layout wraps
// its pages (an unknown path in a group is the layout with no page, and an
// unknown path outside of them is Root with no page). The docs are one page
// for every path under /docs.
const topRoutes = [
  ...Object.entries(topPages).map(([path, element]) => ({ path, element })),
  { path: "/games", element: <LoadGamesPage /> },
  { path: "/games/:slug/*?", layout: GamePage, pages: gamePages },
  { path: "/docs/*?", element: <DocsPage /> },
];

// Every page as a path pattern, in the order the pages are listed in
export const routePatterns = topRoutes.flatMap(({ path, pages }) =>
  pages ? Object.keys(pages) : [path],
);

const pages = (list) => (
  <Switch>
    {Object.entries(list).map(([path, element]) => (
      <Route key={path} path={path}>
        {element}
      </Route>
    ))}
  </Switch>
);

const AppRoutes = () => (
  <RouteErrorBoundary>
    <Root>
      <Switch>
        {topRoutes.map(({ path, element, layout: Layout, pages: list }) => (
          <Route key={path} path={path}>
            {Layout ? <Layout>{pages(list)}</Layout> : element}
          </Route>
        ))}
      </Switch>
    </Root>
  </RouteErrorBoundary>
);

export default AppRoutes;
