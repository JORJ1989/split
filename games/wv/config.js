window.KC_CONFIG = window.KC_CONFIG || {};
// ?map=elk loads the Elk River Valley pack: tiles built only from the OpenStreetMap files supplied for it (see tools/osm2tiles.py)
(function () {
  var m = new URLSearchParams(location.search).get('map');
  if (m === 'elk') Object.assign(window.KC_CONFIG, {
    customMap: 'elk', customTitle: 'Elk River Valley', tiles: 'maps/elk/14/{x}/{y}.json.gz', xtraIndex: null, meta: 'maps/elk/meta.json',
    previewBox: [-81.4363, 38.4271, -81.2327, 38.5178], onlyStarts: true, starts: [["Kelly Hill (Elk River Valley)", -81.3634526, 38.4831533], ["Clendenin (Elk River Valley)", -81.3481745, 38.4887089], ["Osborne (Elk River Valley)", -81.3484525, 38.4992642], ["Barren Creek (Elk River Valley)", -81.2831725, 38.4803765], ["Corton (Elk River Valley)", -81.2753947, 38.489543], ["Turner (Elk River Valley)", -81.3112289, 38.4814873], ["Queen Shoals (Elk River Valley)", -81.2831723, 38.4712101], ["Porter (Elk River Valley)", -81.2559496, 38.4834322], ["Reamer (Elk River Valley)", -81.3709526, 38.4759311], ["Three Mile (Elk River Valley)", -81.4295644, 38.4303761], ["Youngs Bottom (Elk River Valley)", -81.4264931, 38.4622519], ["Falling Rock (Elk River Valley)", -81.4015508, 38.4688029], ["Odessa (Elk River Valley)", -81.2378922, 38.4287116]],
  });
})();
