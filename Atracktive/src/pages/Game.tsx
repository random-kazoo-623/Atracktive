import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenuButton,
  IonPage,
  IonProgressBar,
  IonRow,
  IonTitle,
  IonToolbar,
  useIonViewWillEnter,
} from "@ionic/react";
import { useState } from "react";
import DbService, { Score } from "../services/DbService";


const Game: React.FC = () => {
  // leaderboard
  const [leaderboard, setLeaderboard] = useState<Score[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = async () => {
    // get songs from db
    setLoading(true);
    let scores: Score[] = await DbService.getScores();
    if (!scores || scores.length == 0) {
      // reload this after 3 seconds
      await new Promise((r) => setTimeout(r, 3000));
      scores = await DbService.getScores();
    }
    setLeaderboard(scores || []);
    setLoading(false);
  };

  const renderLeaderboard = () => {
    if (loading) {
      return <IonProgressBar type="indeterminate"></IonProgressBar>;
    }

    if (!leaderboard || leaderboard.length == 0) {
      return (
        <div className="ion-text-center">
          <br />
          <IonLabel color={"light"}>No players yet...</IonLabel>
          <br />
          <IonLabel color={"light"}>
            press play to start playing and upload your score!
          </IonLabel>
        </div>
      );
    }

    return (
      <div>
        <IonList className="dark_list">
          {leaderboard.map((entry, index) => (
            <IonItem color={"dark"} key={entry.id}>
              <IonGrid>
                <IonRow>
                  <IonCol size="2">
                    <IonButton>#{index + 1}</IonButton>
                  </IonCol>

                  <IonCol size="8" className="margin_auto ion-text-center">
                    <IonLabel>{entry.username}</IonLabel>
                  </IonCol>

                  <IonCol size="2">
                    <IonButton color={"warning"}>{entry.score}</IonButton>
                  </IonCol>
                </IonRow>
              </IonGrid>
            </IonItem>
          ))}
        </IonList>
      </div>
    );
  };

  // run on page load
  useIonViewWillEnter(() => {
    loadLeaderboard();
  }, []);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color={"dark"}>
          <IonTitle className="ion-text-center">Atracktive</IonTitle>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonButton slot="end" fill="clear" disabled>
            <IonIcon></IonIcon>
          </IonButton>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen color={"dark"}>
        <IonCard color={"primary"}>
          <IonCardHeader>
            <IonCardSubtitle className="ion-text-center">
              Welcome to
            </IonCardSubtitle>
            <IonCardTitle className="ion-text-center" color={"light"}>
              The Guessing Game!
            </IonCardTitle>
            <IonCardSubtitle className="ion-text-center">
              A game where you try to guess a random song's name!
            </IonCardSubtitle>
          </IonCardHeader>

          <IonCardContent>
            <IonButton
              expand="full"
              color={"dark"}
              routerDirection="forward"
              routerLink="/game/play"
            >
              Play
            </IonButton>
          </IonCardContent>
        </IonCard>

        <div>
          <h1 className="ion-text-center">Leaderboard</h1>
          {renderLeaderboard()}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Game;
