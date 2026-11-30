import sys,os,unittest,datetime,tempfile,json
sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from osmkit import *
from osmkit import tagparse as tp,geom as G,export as X
PBF_PATH=os.environ.get('OSM_PBF')
class Tag(unittest.TestCase):
    def test_speed(self):
        self.assertAlmostEqual(tp.maxspeed('35 mph'),56.327,2);self.assertEqual(tp.maxspeed('50'),50)
    def test_len(self):
        self.assertAlmostEqual(tp.length_m("10'"),3.048,3);self.assertEqual(tp.length_m('12 m'),12)
    def test_height(self):self.assertAlmostEqual(tp.height({'building:levels':'3'}),9.6)
    def test_hours(self):
        self.assertTrue(tp.is_open('Mo-Fr 09:00-17:00',datetime.datetime(2026,11,30,10,0)))
        self.assertFalse(tp.is_open('Mo-Fr 09:00-17:00',datetime.datetime(2026,11,29,10,0)))
        self.assertTrue(tp.is_open('24/7'))
        self.assertTrue(tp.is_open('Mo-Su 18:00-02:00',datetime.datetime(2026,11,30,1,0)))
    def test_phone(self):self.assertEqual(tp.phone('(304) 555-0100'),'+13045550100')
    def test_colour(self):self.assertEqual(tp.colour('#abc'),'#aabbcc')
    def test_oneway(self):self.assertEqual(tp.oneway({'junction':'roundabout'}),1)
class Geo(unittest.TestCase):
    def test_area(self):self.assertEqual(G.area([(0,0),(10,0),(10,10),(0,10)]),100)
    def test_hav(self):self.assertAlmostEqual(G.haversine((0,0),(0,1)),111195,-2)
    def test_pip(self):self.assertTrue(G.point_in_poly((5,5),[(0,0),(10,0),(10,10),(0,10)]))
    def test_rdp(self):self.assertEqual(len(G.rdp([(0,0),(5,0.01),(10,0)],0.1)),2)
    def test_tri(self):self.assertEqual(len(G.triangulate([(0,0),(4,0),(4,4),(2,2),(0,4)])),3)
    def test_obb(self):
        o=G.oriented_bbox([(0,0),(10,0),(10,4),(0,4)]);self.assertAlmostEqual(o[2]*o[3],40,3)
    def test_clip(self):self.assertAlmostEqual(G.area(G.clip_polygon_rect([(0,0),(10,0),(10,10),(0,10)],(5,5,20,20))),25)
    def test_proj(self):
        P=G.LocalProjection(38,-81);p=(38.01,-81.02);q=P.inv(P.fwd(p));self.assertAlmostEqual(p[0],q[0],9)
class Tax(unittest.TestCase):
    def test_size(self):self.assertGreaterEqual(len(CATALOG),1000)
    def test_classify(self):self.assertEqual(primary({'amenity':'cafe','cuisine':'pizza'}).id,'amenity=cafe')
class Roundtrip(unittest.TestCase):
    def test_xml_graph(self):
        d=OSMData()
        for i,(a,b) in enumerate([(0,0),(0,0.001),(0.001,0.001),(0.001,0)],1):d.nodes[i]=Node(i,a,b)
        d.ways[1]=Way(1,[1,2,3],{'highway':'residential'});d.ways[2]=Way(2,[3,4],{'highway':'primary'});d.ways[3]=Way(3,[1,2,3,4,1],{'building':'house','building:levels':'2'})
        p=tempfile.mktemp('.osm');write_xml(d,p);e=load(p);self.assertEqual(e.stats()['ways'],3)
        g=Graph.from_data(e);r=g.route(1,4);self.assertIsNotNone(r);self.assertEqual(g.nearest((0.0,0.0)),1)
        fs=extract(e);self.assertTrue(any(f.type=='polygon' for f in fs))
        sc=X.game_json(fs);self.assertEqual(len(sc['buildings']),1);self.assertEqual(len(sc['roads']),2)
class Real(unittest.TestCase):
    @unittest.skipUnless(PBF_PATH,'set OSM_PBF')
    def test_clendenin(self):
        d=load(PBF_PATH,bbox=G.bbox_around((38.4833,-81.3489),600));self.assertGreater(len(d.ways),50)
        fs=extract(d);self.assertTrue(any(f.ftype and f.ftype.category=='highway' for f in fs))
        g=Graph.from_data(d);self.assertGreater(g.stats()['edges'],20)
if __name__=='__main__':unittest.main()
