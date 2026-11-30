"""Element model for osmkit."""
class Meta:
    __slots__=('version','timestamp','changeset','uid','user')
    def __init__(s,version=0,timestamp=0,changeset=0,uid=0,user=''):
        s.version=version;s.timestamp=timestamp;s.changeset=changeset;s.uid=uid;s.user=user
class Node:
    __slots__=('id','lat','lon','tags','meta')
    kind='node'
    def __init__(s,id,lat,lon,tags=None,meta=None):
        s.id=id;s.lat=lat;s.lon=lon;s.tags=tags or {};s.meta=meta
    def __repr__(s):return 'Node(%d,%.6f,%.6f,%r)'%(s.id,s.lat,s.lon,s.tags)
class Way:
    __slots__=('id','refs','tags','meta')
    kind='way'
    def __init__(s,id,refs,tags=None,meta=None):
        s.id=id;s.refs=refs;s.tags=tags or {};s.meta=meta
    @property
    def closed(s):return len(s.refs)>3 and s.refs[0]==s.refs[-1]
    def __repr__(s):return 'Way(%d,%d refs,%r)'%(s.id,len(s.refs),s.tags)
class Member:
    __slots__=('type','ref','role')
    def __init__(s,type,ref,role):s.type=type;s.ref=ref;s.role=role
    def __repr__(s):return 'Member(%s,%d,%r)'%(s.type,s.ref,s.role)
class Relation:
    __slots__=('id','members','tags','meta')
    kind='relation'
    def __init__(s,id,members,tags=None,meta=None):
        s.id=id;s.members=members;s.tags=tags or {};s.meta=meta
    def __repr__(s):return 'Relation(%d,%d members,%r)'%(s.id,len(s.members),s.tags)
class OSMData:
    """In-memory dataset: nodes id->Node, ways id->Way, relations id->Relation."""
    def __init__(s):
        s.nodes={};s.ways={};s.relations={};s.bbox=None;s.header={}
    def way_coords(s,w):
        n=s.nodes;return [(n[r].lat,n[r].lon) for r in w.refs if r in n]
    def stats(s):return {'nodes':len(s.nodes),'ways':len(s.ways),'relations':len(s.relations)}
