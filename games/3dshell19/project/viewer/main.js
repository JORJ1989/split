import { startViewer } from './viewer.js';
import { serverHost } from './host.js';

const $ = (id) => document.getElementById(id);
const ui = {
  canvas: $('view'), minimap: $('minimap'), title: $('title'), status: $('status'), street: $('street'),
  attribution: $('credit'), streetButton: $('streetButton'), playButton: $('playButton'), actionButton: $('actionButton'),
  speed: $('speed'), help: $('help'), hint: $('hint'), jobButton: $('jobButton'), muteButton: $('muteButton'),
  cash: $('cash'), clock: $('clock'), timeButton: $('timeButton'), weatherButton: $('weatherButton'), health: $('health'), stars: $('stars'), job: $('job'), nextButton: $('nextButton'),
  placesButton: $('placesButton'), controlsButton: $('controlsButton'), fullButton: $('fullButton'),
  places: $('places'), placesClose: $('placesClose'), placeSearch: $('placeSearch'), placeList: $('placeList'), placeNote: $('placeNote'),
  homeButton: $('homeButton'), setHomeButton: $('setHomeButton'), controls: $('controls'), controlsClose: $('controlsClose'),
  stick: $('stick'), touchButtons: [...document.querySelectorAll('#tbuttons button')], loading: $('loading'), loadingText: $('loadingText'),
  start: $('start'), playNow: $('playNow'), startWhere: $('startWhere'), startElsewhere: $('startElsewhere'), startExplore: $('startExplore'),
};
const fail = (e) => { console.error(e); ui.title.textContent = `Could not load: ${e.message}`; };
try {
  // HOST START
  const host = await serverHost();
  // HOST END
  window.viewer = await startViewer(host, ui);
} catch (e) { fail(e); }
