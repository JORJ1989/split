"""Feature catalogue: every (key,value) pair below is one feature type."""
# key -> (category, geometry hint, default colour, default height m, values)
_T={
'amenity':('amenity','poi','#e0a030',6,"""bar pub cafe restaurant fast_food food_court ice_cream biergarten bbq drinking_water
school kindergarten college university library language_school music_school driving_school research_institute training childcare prep_school
bank atm bureau_de_change payment_terminal money_transfer
hospital clinic doctors dentist pharmacy veterinary nursing_home social_facility baby_hatch blood_donation
police fire_station courthouse prison townhall post_office post_box post_depot ranger_station public_building coast_guard
place_of_worship monastery grave_yard crematorium funeral_hall mortuary
theatre cinema arts_centre nightclub casino gambling studio planetarium stripclub brothel community_centre social_centre events_venue conference_centre exhibition_centre
fuel charging_station car_wash car_rental car_sharing parking parking_space parking_entrance bicycle_parking bicycle_rental bicycle_repair_station boat_rental taxi bus_station ferry_terminal motorcycle_parking motorcycle_rental scooter_rental vehicle_inspection
toilets shower bench shelter waste_basket waste_disposal waste_transfer_station recycling vending_machine sanitary_dump_station watering_place water_point fountain clock telephone
marketplace kitchen lounge love_hotel photo_booth public_bath dive_centre animal_shelter animal_boarding animal_breeding hunting_stand give_box mailroom parcel_locker
bicycle_wash dojo gym internet_cafe locker luggage_locker smoking_area table trolley_bay user_defined bureau lost_property reception_desk""" ),
'shop':('shop','poi','#c05090',5,"""alcohol bakery beverages brewing_supplies butcher cheese chocolate coffee confectionery convenience deli dairy farm frozen_food greengrocer health_food ice_cream pasta pastry seafood spices tea tortilla water wine
department_store general kiosk mall supermarket wholesale
baby_goods bag boutique clothes fabric fashion_accessories jewelry leather sewing shoes tailor watches wool
charity second_hand variety_store
beauty chemist cosmetics erotic hairdresser herbalist massage medical_supply nutrition_supplements optician perfumery piercing tattoo
agrarian appliance bathroom_furnishing doityourself electrical energy fireplace florist garden_centre garden_furniture fuel glaziery groundskeeping hardware houseware locksmith paint security trade windows
antiques bed candles carpet curtain furniture interior_decoration kitchen lamps lighting tiles
computer electronics hifi mobile_phone radiotechnics telecommunication vacuum_cleaner
atv bicycle boat car car_parts car_repair car_wash caravan fishing golf hunting jetski military motorcycle outdoor scuba_diving ski snowmobile sports surf swimming_pool tyres trailer
art collector craft frame games model music musical_instrument photo camera trophy video video_games anime
books gift lottery newsagent stationery ticket
bookmaker copyshop dry_cleaning e-cigarette funeral_directors laundry money_lender party pawnbroker pet pet_grooming pest_control pyrotechnics religion storage_rental tobacco toys travel_agency vacant weapons outpost bulk_purchase hearing_aids cannabis""" ),
'building':('building','area','#b0a090',7,"""yes apartments bungalow cabin detached dormitory farm ground_station hotel house houseboat residential semidetached_house static_caravan terrace
commercial industrial kiosk office retail supermarket warehouse
bakehouse college fire_station government hospital kindergarten public school train_station transportation university
barn conservatory cowshed farm_auxiliary greenhouse slurry_tank stable sty livestock
civic grandstand hangar roof shed carport garage garages parking
bridge bunker digester service tent tree_house ruins construction container boathouse gatehouse
cathedral chapel church monastery mosque presbytery religious shrine synagogue temple
data_center storage_tank silo toilets stadium sports_hall sports_centre manufacture military pavilion allotment_house hut unclassified""" ),
'highway':('highway','line','#f0e0a0',0,"""motorway trunk primary secondary tertiary unclassified residential
motorway_link trunk_link primary_link secondary_link tertiary_link
living_street service pedestrian track bus_guideway escape raceway road busway
footway bridleway steps corridor path cycleway via_ferrata
proposed construction
bus_stop crossing cycle_barrier elevator emergency_access_point emergency_bay give_way milestone mini_roundabout motorway_junction passing_place platform rest_area speed_camera speed_display stop street_lamp services toll_gantry traffic_mirror traffic_signals trailhead turning_circle turning_loop""" ),
'landuse':('landuse','area','#90c070',0,"""commercial construction education fairground industrial residential retail institutional
allotments farmland farmyard flowerbed forest greenhouse_horticulture meadow orchard plant_nursery vineyard aquaculture
basin brownfield cemetery depot garages grass greenfield landfill military port quarry railway recreation_ground religious reservoir salt_pond village_green
conservation animal_keeping""" ),
'natural':('natural','area','#70a060',0,"""fell grassland heath moor scrub tree tree_row tundra wood
bay beach blowhole cape coastline crevasse geyser glacier hot_spring isthmus mud peninsula reef shingle shoal spring strait water wetland
arete bare_rock blockfield cliff dune earth_bank fumarole gully hill peak ridge rock saddle sand scree sinkhole stone valley volcano cave_entrance
bush mountain_pass landslide rapids waterfall tree_stump sinkhole" """ ),
'waterway':('water','line','#5090d0',0,"""river riverbank stream tidal_channel canal drain ditch pressurised fairway dock boatyard waterfall weir dam lock_gate sluice_gate turning_point water_point fuel check_dam rapids""" ),
'railway':('rail','line','#707070',0,"""rail light_rail subway tram narrow_gauge monorail funicular miniature preserved abandoned disused construction proposed
station halt tram_stop subway_entrance platform switch crossing level_crossing buffer_stop derail signal milestone railway_crossing turntable roundhouse wash""" ),
'leisure':('leisure','area','#80c080',0,"""adult_gaming_centre amusement_arcade beach_resort bandstand bird_hide common dance dog_park escape_game firepit fishing fitness_centre fitness_station garden golf_course hackerspace horse_riding ice_rink marina miniature_golf nature_reserve outdoor_seating park picnic_table pitch playground resort sauna slipway sports_centre sports_hall stadium summer_camp swimming_area swimming_pool tanning_salon track trampoline_park water_park wildlife_hide""" ),
'tourism':('tourism','poi','#d06060',0,"""alpine_hut apartment aquarium artwork attraction camp_pitch camp_site caravan_site chalet gallery guest_house hostel hotel information motel museum picnic_site theme_park viewpoint wilderness_hut zoo yes""" ),
'historic':('historic','poi','#a08060',0,"""aircraft archaeological_site battlefield bomb_crater boundary_stone building cannon castle charcoal_pile church city_gate citywalls fort gallows highwater_mark locomotive manor memorial milestone monastery monument mine optical_telegraph pillory pond ruins rune_stone ship shrine tomb tower wayside_cross wayside_shrine wreck yes""" ),
'man_made':('man_made','poi','#808080',0,"""adit beacon breakwater bridge bunker_silo carpet_hanger cairn chimney clearcut cooling_tower crane cross dolphin dyke embankment flagpole gasometer goods_conveyor groyne guard_rail kiln lighthouse manhole mast mineshaft monitoring_station obelisk observatory offshore_platform petroleum_well pier pipeline pumping_station reservoir_covered silo snow_fence snow_net storage_tank street_cabinet surveillance survey_point telescope tower training_area wastewater_plant water_tap water_tower water_well water_works watermill wildlife_crossing windmill works utility_pole""" ),
'power':('power','poi','#c0c040',0,"""cable catenary_mast compensator converter generator heliostat insulator line minor_line plant pole portal substation switch switchgear terminal tower transformer""" ),
'barrier':('barrier','line','#a0a0a0',1,"""cable_barrier city_wall ditch fence guard_rail handrail hedge kerb retaining_wall wall
block bollard border_control bump_gate bus_trap cattle_grid chain cycle_barrier debris entrance full-height_turnstile gate hampshire_gate height_restrictor jersey_barrier kissing_gate lift_gate log motorcycle_barrier rope sally_port spikes stile swing_gate toll_booth turnstile sump_buster yes""" ),
'office':('office','poi','#6080c0',6,"""accountant adoption_agency advertising_agency architect association charity company construction_company consulting coworking diplomatic educational_institution employment_agency energy_supplier estate_agent financial financial_advisor forestry foundation government guide insurance it lawyer logistics moving_company newspaper ngo notary political_party quango religion research surveyor tax_advisor telecommunication therapist travel_agent university water_utility yes""" ),
'craft':('craft','poi','#b07040',5,"""agricultural_engines basket_maker beekeeper blacksmith boatbuilder bookbinder brewery builder carpenter carpet_layer caterer chimney_sweeper cleaning clockmaker confectionery cooper dressmaker electrician electronics_repair embroiderer engraver floorer gardener glaziery goldsmith grinding_mill handicraft hvac insulation jeweller key_cutter locksmith metal_construction mint musical_instrument oil_mill optician painter parquet_layer paver photographer photographic_laboratory plasterer plumber pottery rigger roofer saddler sailmaker sawmill scaffolder sculptor shoemaker signmaker stonemason stove_fitter tailor tiler tinsmith upholsterer watchmaker water_well window_construction winery""" ),
'emergency':('emergency','poi','#e04040',0,"""ambulance_station assembly_point defibrillator disaster_help drinking_water emergency_ward_entrance fire_alarm_box fire_extinguisher fire_flapper fire_hose fire_hydrant first_aid_kit life_ring lifeguard phone water_tank suction_point siren air_rescue_service coast_guard mountain_rescue ses_station""" ),
'healthcare':('health','poi','#e06080',6,"""alternative audiologist birthing_center blood_donation counselling dialysis hospice laboratory midwife occupational_therapist optometrist physiotherapist podiatrist psychotherapist rehabilitation sample_collection speech_therapist vaccination_centre clinic doctor dentist pharmacy hospital nurse""" ),
'aeroway':('aero','poi','#a090c0',0,"""aerodrome apron gate hangar helipad heliport navigationaid parking_position runway spaceport stopway taxilane taxiway terminal windsock holding_position""" ),
'public_transport':('transit','poi','#4090c0',0,"""platform station stop_position stop_area""" ),
'sport':('sport','tag','#60b060',0,"""9pin 10pin american_football archery athletics australian_football badminton bandy baseball basketball beachvolleyball billiards bmx bobsleigh boules bowls boxing canadian_football canoe chess climbing climbing_adventure cricket cricket_nets croquet curling cycling darts dog_racing equestrian fencing field_hockey free_flying futsal gaelic_games golf gymnastics handball hockey horse_racing horseshoes ice_hockey ice_skating ice_stock judo karting kickboxing korfball lacrosse model_aerodrome motocross motor multi netball obstacle_course orienteering paddle_tennis paintball parachuting pelota racquet rc_car roller_skating rowing rugby_league rugby_union running sailing scuba_diving shooting skateboard skiing snooker soccer softball speedway squash sumo surfing swimming table_tennis table_soccer taekwondo tennis toboggan ultimate volleyball wakeboarding water_ski weightlifting wrestling yoga disc_golf pickleball""" ),
'cuisine':('cuisine','tag','#d08030',0,"""afghan african american arab argentinian asian barbecue bagel bbq brazilian breakfast burger cake cajun cambodian caribbean chicken chinese chili chinese_noodles coffee_shop crepe cuban curry czech dessert diner dumplings donut egyptian english ethiopian filipino fish fish_and_chips french fusion german greek grill hawaiian hot_dog hungarian ice_cream indian indonesian international irish italian jamaican japanese kebab korean latin_american lebanese malaysian mediterranean mexican middle_eastern mongolian moroccan noodle pakistani pasta peruvian pizza polish portuguese pretzel ramen regional russian salad sandwich sausage seafood soul_food soup southern spanish steak_house sushi swedish taiwanese tapas tea tex-mex thai turkish ukrainian vegan vegetarian venezuelan vietnamese wings""" ),
'religion':('religion','tag','#9080c0',0,"""christian muslim jewish buddhist hindu sikh shinto taoist jain bahai multifaith pagan spiritualist unitarian_universalist animist confucian zoroastrian""" ),
'denomination':('religion','tag','#9080c0',0,"""baptist catholic roman_catholic methodist united_methodist lutheran presbyterian episcopal anglican pentecostal assemblies_of_god church_of_christ church_of_god orthodox mormon jehovahs_witness adventist seventh_day_adventist nazarene quaker mennonite brethren evangelical non_denominational apostolic southern_baptist free_methodist wesleyan reformed congregational""" ),
'surface':('surface','tag','#999999',0,"""asphalt concrete paving_stones sett unhewn_cobblestone cobblestone metal wood stepping_stones rubber tiles paved unpaved compacted fine_gravel gravel rock pebblestone ground dirt earth grass mud sand woodchips snow ice salt clay tartan artificial_turf acrylic carpet""" ),
'military':('military','poi','#708050',0,"""airfield barracks bunker checkpoint danger_area naval_base nuclear_explosion_site obstacle_course office range training_area trench""" ),
'place':('place','poi','#ffffff',0,"""country state region province district county municipality city borough suburb quarter neighbourhood city_block plot town village hamlet isolated_dwelling farm allotments locality island islet archipelago square sea ocean""" ),
'boundary':('boundary','line','#c060c0',0,"""administrative national_park protected_area political postal_code maritime marker aboriginal_lands civil census hazard disputed forest forest_compartment low_emission_zone special_economic_zone""" ),
'route':('route','line','#e08080',0,"""bicycle bus ferry foot hiking horse inline_skates light_rail mtb piste power railway road running ski subway train tram trolleybus detour fitness_trail pipeline""" ),
'club':('club','poi','#c09060',5,"""sport social scout youth fraternity freemasonry veterans music art automobile board_games chess cooking dance game gaming hunting motorcycle yacht""" ),
'geological':('geological','poi','#907050',0,"""moraine outcrop palaeontological_site volcanic_caldera_rim volcanic_lava_field volcanic_vent fault""" ),
'junction':('junction','tag','#aaaaaa',0,"""roundabout circular jughandle yes""" ),
'bridge':('structure','tag','#888888',0,"""yes viaduct aqueduct boardwalk cantilever covered movable trestle suspension simple_brunnel""" ),
'tunnel':('structure','tag','#555555',0,"""yes culvert building_passage avalanche_protector flooded""" ),
'access':('access','tag','#777777',0,"""yes no private permissive customers delivery destination agricultural forestry permit""" ),
'smoothness':('surface','tag','#999999',0,"""excellent good intermediate bad very_bad horrible very_horrible impassable""" ),
'tracktype':('surface','tag','#999999',0,"""grade1 grade2 grade3 grade4 grade5""" ),
'sac_scale':('trail','tag','#aa6644',0,"""hiking mountain_hiking demanding_mountain_hiking alpine_hiking demanding_alpine_hiking difficult_alpine_hiking""" ),
'mtb:scale':('trail','tag','#aa6644',0,"""0 1 2 3 4 5 6""" ),
'landcover':('landcover','area','#88aa66',0,"""trees grass scrub crops bare_rock water wetland built_up""" ),
'seamark:type':('seamark','poi','#4466aa',0,"""buoy_lateral buoy_cardinal beacon_lateral light_minor light_major harbour anchorage wreck rock""" ),
'disused:amenity':('disused','poi','#555555',0,"""restaurant bank school fuel cafe pub post_office""" ),
'disused:shop':('disused','poi','#555555',0,"""yes convenience supermarket clothes""" ),
'telecom':('telecom','poi','#6666aa',0,"""exchange data_center connection_point service_device""" ),
'attraction':('attraction','poi','#d06060',0,"""amusement_ride animal maze summer_toboggan carousel train water_slide""" ),
}
class FType:
    __slots__=('key','value','id','category','geom','color','height','label')
    def __init__(s,key,value,cat,geom,color,height):
        s.key=key;s.value=value;s.id=key+'='+value;s.category=cat;s.geom=geom;s.color=color;s.height=height
        s.label=value.replace('_',' ').replace('-',' ').title()
    def __repr__(s):return 'FType(%s)'%s.id
CATALOG={}
for _k,(_c,_g,_col,_h,_v) in _T.items():
    for _x in _v.replace('"','').split():
        CATALOG[_k+'='+_x]=FType(_k,_x,_c,_g,_col,_h)
KEYS=tuple(_T)
BY_CATEGORY={}
for _f in CATALOG.values():BY_CATEGORY.setdefault(_f.category,[]).append(_f)
# value overrides
_H={'building=house':6,'building=apartments':14,'building=church':12,'building=cathedral':30,'building=hospital':18,'building=school':8,'building=warehouse':9,'building=industrial':10,'building=garage':3,'building=garages':3,'building=shed':3,'building=carport':3,'building=barn':8,'building=silo':18,'building=hangar':14,'building=stadium':20,'building=hotel':16,'building=university':14,'building=commercial':8,'building=retail':6,'building=roof':4,'building=greenhouse':4,'building=tower':30}
for _i,_h in _H.items():
    if _i in CATALOG:CATALOG[_i].height=_h
_C={'natural=water':'#4a90d9','natural=wood':'#4f8a43','natural=scrub':'#7fa05a','natural=bare_rock':'#8a8a80','natural=sand':'#e0d090','natural=beach':'#f0e0a0','landuse=forest':'#4f8a43','landuse=residential':'#d8c8b8','landuse=industrial':'#c0b0c0','landuse=commercial':'#e0b0b0','landuse=farmland':'#d8e0a0','landuse=meadow':'#a8d080','landuse=cemetery':'#b0c0a0','landuse=quarry':'#b0a090','highway=motorway':'#e06080','highway=trunk':'#e08060','highway=primary':'#f0a060','highway=secondary':'#f0d070','highway=tertiary':'#ffffa0','highway=residential':'#ffffff','highway=footway':'#c08080','highway=path':'#a06040','highway=cycleway':'#4060d0'}
for _i,_c in _C.items():
    if _i in CATALOG:CATALOG[_i].color=_c
def classify(tags):
    """All catalogue matches for a tag dict (multi-valued tags split on ';')."""
    out=[]
    for k in KEYS:
        v=tags.get(k)
        if v is None:continue
        for x in v.split(';'):
            f=CATALOG.get(k+'='+x.strip())
            if f:out.append(f)
    return out
PRIMARY_ORDER=('highway','railway','waterway','aeroway','building','amenity','shop','tourism','historic','leisure','office','craft','healthcare','emergency','man_made','power','natural','landuse','barrier','place','boundary','route','public_transport','military','club')
def primary(tags):
    for k in PRIMARY_ORDER:
        v=tags.get(k)
        if v is None:continue
        f=CATALOG.get(k+'='+v.split(';')[0].strip())
        if f:return f
    return None
def search(text):
    t=text.lower();return [f for f in CATALOG.values() if t in f.id or t in f.label.lower()]
