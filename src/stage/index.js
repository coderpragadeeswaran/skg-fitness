/* Loads the stage once, in the right order. */
import { App } from './app';
import './photoList';
import './photoPlan';
import './newPhotos';
import './sceneList';
import './lines';
import './themes';
import './kit';
import './livePhoto';
import './figureView';
import './shareCard';

App.nameOf = (url) => url || '';
App.photos = { ...App.photos, ...App.newPhotos };
App.sceneList = [...App.newScenes, ...App.sceneList];
export { App };
