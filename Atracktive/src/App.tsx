import { Redirect, Route } from "react-router-dom";
import {
  IonApp,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonList,
  IonMenu,
  IonMenuButton,
  IonMenuToggle,
  IonRouterLink,
  IonRouterOutlet,
  IonTitle,
  IonToolbar,
  setupIonicReact,
} from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";

/* Pages */
import Home from "./pages/Home";
import Play from "./pages/Play";
import Playlists from "./pages/Playlists";
import Game from "./pages/Game";
import Settings from "./pages/Settings";
import PickSongs from "./pages/PickSongs";
import GamePlay from "./pages/GamePlay";

/* Icons */
import {
  gameControllerSharp,
  homeSharp,
  musicalNotesSharp,
  settingsSharp,
} from "ionicons/icons";

/* Core CSS required for Ionic components to work properly */
import "@ionic/react/css/core.css";

/* Basic CSS for apps built with Ionic */
import "@ionic/react/css/normalize.css";
import "@ionic/react/css/structure.css";
import "@ionic/react/css/typography.css";

/* Optional CSS utils that can be commented out */
import "@ionic/react/css/padding.css";
import "@ionic/react/css/float-elements.css";
import "@ionic/react/css/text-alignment.css";
import "@ionic/react/css/text-transformation.css";
import "@ionic/react/css/flex-utils.css";
import "@ionic/react/css/display.css";

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

import "@ionic/react/css/palettes/high-contrast.always.css";
/* import '@ionic/react/css/palettes/dark.class.css'; */
// import '@ionic/react/css/palettes/dark.system.css';

/* Theme variables */
import "./theme/variables.css";

setupIonicReact();

const App: React.FC = () => (
  <IonApp>
    <IonReactRouter>
      {/* Side Menu */}
      <IonMenu contentId="main" type="overlay">
        <IonHeader>
          <IonToolbar color={"dark"}>
            <IonMenuButton slot="start" />
            <IonTitle>Atracktive</IonTitle>
          </IonToolbar>
        </IonHeader>

        <IonContent>
          <IonList>
            <IonMenuToggle>
              <IonItem routerLink="/home">
                <IonRouterLink style={{ color: "black" }}>
                  <IonIcon icon={homeSharp} /> Home
                </IonRouterLink>
              </IonItem>
            </IonMenuToggle>

            <IonMenuToggle>
              <IonItem routerLink="/playlists">
                <IonRouterLink style={{ color: "black" }}>
                  <IonIcon icon={musicalNotesSharp} /> Playlists
                </IonRouterLink>
              </IonItem>
            </IonMenuToggle>

            <IonMenuToggle>
              <IonItem routerLink="/game">
                <IonRouterLink style={{ color: "black" }}>
                  <IonIcon icon={gameControllerSharp} /> The Guessing Game
                </IonRouterLink>
              </IonItem>
            </IonMenuToggle>

            <IonMenuToggle>
              <IonItem routerLink="/settings">
                <IonRouterLink style={{ color: "black" }}>
                  <IonIcon icon={settingsSharp} /> Settings
                </IonRouterLink>
              </IonItem>
            </IonMenuToggle>
          </IonList>
        </IonContent>
      </IonMenu>

      {/* Routes */}
      <IonRouterOutlet id="main">
        <Route exact path="/home">
          <Home />
        </Route>
        <Route exact path="/">
          <Redirect to={"/home"} />
        </Route>
        <Route exact path="/play">
          <Play />
        </Route>
        <Route exact path="/playlists">
          <Playlists />
        </Route>
        <Route exact path="/game">
          <Game />
        </Route>
        <Route exact path="/game/play">
          <GamePlay />
        </Route>
        <Route exact path="/settings">
          <Settings />
        </Route>
        <Route exact path="/settings/pick-songs">
          <PickSongs />
        </Route>
      </IonRouterOutlet>
    </IonReactRouter>
  </IonApp>
);

export default App;
