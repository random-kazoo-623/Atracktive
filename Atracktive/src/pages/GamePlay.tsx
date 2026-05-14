import { Capacitor } from "@capacitor/core";
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonImg,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonMenuButton,
  IonPage,
  IonPopover,
  IonProgressBar,
  IonRow,
  IonTitle,
  IonToast,
  IonToolbar,
  useIonViewWillEnter,
} from "@ionic/react";
import { chevronDownSharp } from "ionicons/icons";
import { useEffect, useRef, useState } from "react";
import DbService, { Song } from "../services/DbService";

const GamePlay: React.FC = () => {
  const [popoverGameOver, setPopoverGameOver] = useState(false);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const audioRef = useRef<HTMLAudioElement>(new Audio());
  const timeoutRef = useRef<number | null>(null); // timeout id to stop midplay
  const [playbackPoint, setPlaybackPoint] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [correctSong, setCorrectSong] = useState(new Song()); // correct song id
  const [score, setScore] = useState(0);
  const [isHint, setIsHint] = useState(false);
  const [isOver, setIsOver] = useState(false);
  const [hint, setHint] = useState("");
  const [username, setUsername] = useState("");
  const [showToast_message, setShowToast_message] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const loadRandomSongs = async () => {
    // get songs from db
    let songs: Song[] | undefined = await DbService.getRandomSongs(4);
    setLoading(true);
    if (!songs || songs.length == 0) {
      // reload this after 3 seconds
      await new Promise((r) => setTimeout(r, 3000));
      songs = await DbService.getRandomSongs(4);
    }
    setSongs(songs || []);
    setLoading(false);

    // pick a random song
    if (songs.length > 0) {
      const correctSong = songs[Math.floor(Math.random() * songs.length)];
      setCorrectSong(correctSong);
      audioRef.current.src = encodeURI(Capacitor.convertFileSrc(correctSong.file_path));
      // pick a random duration in the song
      let randomTime: number =
        Math.random() * (correctSong.duration / 1000) - 10;
      if (randomTime < 0) randomTime = 0;
      // prevent when  the time is set before source is finished loading
      audioRef.current.onloadedmetadata = () => {
        audioRef.current.currentTime = randomTime;
      };
      setPlaybackPoint(randomTime);

      //logging
      console.log("[INFO] song path:", audioRef.current.src);
      console.log("[INFO] Playback point:", randomTime);
    }
  };

  const renderRandomSongs = () => {
    if (loading) {
      return <IonProgressBar type="indeterminate"></IonProgressBar>;
    }
    if (!songs || songs.length == 0) {
      return (
        <IonContent className="ion-text-center">
          <IonLabel color={"light"}>No Songs yet...</IonLabel>
          <br />
          <IonLabel color={"light"}>
            This game needs songs indexed in order to run, go to setting and
            click Index.
          </IonLabel>
          <br />
          <IonButton routerLink="/settings" routerDirection="forward">
            Settings
          </IonButton>
        </IonContent>
      );
    }

    // split songs into groups of 2 (totally not copied from the PLaylists page haha)
    // a nested array containing the elements that is an array of 2 songs
    const songPairs: Song[][] = [];
    for (let i: number = 0; i < songs.length; i += 2) {
      const song1 = songs[i];
      let song2 = null;
      try {
        song2 = songs[i + 1];
      } catch {
        song2 = null;
      }
      if (song2) {
        songPairs.push([song1, song2 ?? new Song()]);
      } else songPairs.push([song1]);
    }

    console.log("pairs", songPairs);

    return (
      <IonList className="dark_list">
        {songPairs.map((pair) => (
          <IonItem color={"dark"}>
            <IonGrid>
              <IonRow className="song_container">
                {pair.map((song) => (
                  <IonCol size="6">
                    <IonButton
                      fill="clear"
                      expand="block"
                      onClick={() => {
                        checkGuess(song.id);
                      }}
                      color={"light"}
                      className="ion-no-padding"
                    >
                      <div>
                        <IonImg
                          src={
                            Capacitor.convertFileSrc(song.cover_path) ??
                            "/assets/song_cover_placeholder.png"
                          }
                        ></IonImg>
                        <h3 className="ion-no-margin ion-text-center ion-text-sm">
                          {song.title}
                        </h3>
                      </div>
                    </IonButton>
                  </IonCol>
                ))}
              </IonRow>
            </IonGrid>
          </IonItem>
        ))}
      </IonList>
    );
  };

  const checkGuess = (songID: number) => {
    // stop timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      setIsPlaying(false);
    }
    if (songID == correctSong.id && !isOver) {
      // check if hint was given
      let newScore = score;
      if (isHint) newScore += 5;
      else newScore += 10;

      setToastMessage(
        "Correct! + " + (newScore - score).toString() + " points.",
      );
      setShowToast_message(true);

      // append to score
      setScore(newScore);

      // get new songs
      loadRandomSongs();
      setHint("");
      setIsHint(false);
    } else {
      setIsOver(true);
      // open the game over popup to prompt user input
      setPopoverGameOver(true);
    }
  };

  const showHint = () => {
    setIsHint(true);
    setHint("This song is from the album: " + correctSong.album);
  };

  const addScore = async () => {
    // check if a name was supplied
    if (username === "") {
      setToastMessage("Name should not be empty!");
      setShowToast_message(true);
      return;
    }
    await DbService.saveScore(username, score);
    // reset variables
    setUsername("");
    setScore(0);
    setHint("");
    setIsHint(false);
    setIsOver(false);
    // get new songs
    loadRandomSongs();
    setIsPlaying(false);
    setPopoverGameOver(false);
  };

  const playAudio = async () => {
    if (isPlaying) return;
    console.log("[INFO] Playing random song...");
    await audioRef.current.play();
    setIsPlaying(true);

    // set timeout
    timeoutRef.current = setTimeout(() => {
      audioRef.current.pause();

      console.log("[INFO] Paused random song...");
      audioRef.current.currentTime = playbackPoint;
      setIsPlaying(false);

      console.log("[INFO] song path 2:", audioRef.current.src);
      console.log("[INFO] Playback point 2:", playbackPoint);
    }, 10000);
  };

  useIonViewWillEnter(() => {
    loadRandomSongs();
  }, []);

  // when user navigates to another page
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        setIsPlaying(false);
      }

      audioRef.current.pause();
    };
  }, []);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color={"dark"}>
          <IonTitle class="ion-text-center">Atracktive</IonTitle>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonButtons slot="end">
            <IonBackButton
              icon={chevronDownSharp}
              className="ion-no-margin ion-no-padding"
            ></IonBackButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen color={"dark"} className="ion-padding">
        <div className="ion-text-center">
          <h5>Click the Play audio button to start playing.</h5>

          <IonGrid>
            <IonCol>
              <IonButton onClick={playAudio}>Play audio</IonButton>
            </IonCol>
            <IonCol>
              <IonButton onClick={showHint}>Get a hint</IonButton>
            </IonCol>
          </IonGrid>
        </div>

        {hint}
        <br />
        <IonLabel className="ion-text-center">
          Click the correct song being played:
        </IonLabel>

        {renderRandomSongs()}
      </IonContent>

      <IonPopover
        isOpen={popoverGameOver}
        onDidDismiss={() => setPopoverGameOver(false)}
        className="ion-padding"
      >
        <IonContent className="ion-padding ion-text-center">
          <h2>Game Over</h2>
          <h5>The song was {correctSong.title}</h5>
          <h5>Enter Your name below to be in the leaderboard</h5>
          <IonInput
            placeholder="Your name"
            value={username}
            onIonInput={(e) => {
              setUsername(e.detail.value!);
            }}
          ></IonInput>
          <IonButton onClick={addScore}>Add</IonButton>
        </IonContent>
      </IonPopover>

      <IonToast
        isOpen={showToast_message}
        onDidDismiss={() => setShowToast_message(false)}
        message={toastMessage}
        duration={3000}
      ></IonToast>
    </IonPage>
  );
};

export default GamePlay;
