import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonMenuButton,
  IonPage,
  IonTitle,
  IonToolbar
} from '@ionic/react';
import { chevronDownSharp, pauseSharp, playSharp, playSkipBackSharp, playSkipForwardSharp } from 'ionicons/icons';

import Player from '../components/Player';

const Play: React.FC = () => {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color={'dark'}>
          <IonTitle class='ion-text-center'>
            Atracktive</IonTitle>
          <IonButtons slot='start'>
            <IonMenuButton />
          </IonButtons>
          <IonButtons slot='end'>
            <IonBackButton
              icon={chevronDownSharp}
              className='ion-no-margin ion-no-padding'
            >
            </IonBackButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen color={'dark'} className='ion-padding'>
        <Player />
      </IonContent>
    </IonPage>
  );
};

export default Play;
