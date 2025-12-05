import { AUTO, Scale,Game } from 'phaser';
import { PlayTrace } from './scenes/PlayTrace';
import SecondPlay from './scenes/SecondPlay';
import Game3 from './scenes/Game3';
import { Game10 } from './scenes/Game10';
import { Game5 } from './scenes/Game5';
import Game7 from './scenes/Game7';
import Game9 from './scenes/Game9';
// import Game8 from './scenes/Game8';

// Find out more information about the Game Config at:
// https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const config = {
    type: Phaser.AUTO,
    width: window.innerWidth,
    height: window.innerHeight,
    parent: 'game-container',
    backgroundColor: '#ffffff',   // white background
    scale: {
        mode: Phaser.Scale.RESIZE,  // auto fits screen size dynamically
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [ Game9 ]
};

const StartGame = (parent) => {
    return new Game({ ...config, parent });
}

export default StartGame;
