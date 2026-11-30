"""OSM XML reader/writer."""
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape,quoteattr
from .model import *
def _meta(e):
    if e.get('version') is None and e.get('uid') is None:return None
    return Meta(int(e.get('version') or 0),0,int(e.get('changeset') or 0),int(e.get('uid') or 0),e.get('user') or '')
def read_xml(path_or_file):
    cur=None;tags=None
    for ev,e in ET.iterparse(path_or_file,events=('start','end')):
        t=e.tag
        if ev=='start':
            if t=='node':cur=Node(int(e.get('id')),float(e.get('lat',0)),float(e.get('lon',0)),{},_meta(e))
            elif t=='way':cur=Way(int(e.get('id')),[],{},_meta(e))
            elif t=='relation':cur=Relation(int(e.get('id')),[],{},_meta(e))
            elif t=='nd' and cur is not None:cur.refs.append(int(e.get('ref')))
            elif t=='member' and cur is not None:cur.members.append(Member(e.get('type'),int(e.get('ref')),e.get('role') or ''))
            elif t=='tag' and cur is not None:cur.tags[e.get('k')]=e.get('v')
        else:
            if t in('node','way','relation') and cur is not None:
                yield cur;cur=None;e.clear()
def write_xml(data,path,generator='osmkit'):
    with open(path,'w',encoding='utf8') as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<osm version="0.6" generator=%s>\n'%quoteattr(generator))
        def tg(t):
            return ''.join('    <tag k=%s v=%s/>\n'%(quoteattr(k),quoteattr(v)) for k,v in t.items())
        for n in data.nodes.values():
            f.write('  <node id="%d" lat="%.7f" lon="%.7f"%s'%(n.id,n.lat,n.lon,'>\n'+tg(n.tags)+'  </node>\n' if n.tags else '/>\n'))
        for w in data.ways.values():
            f.write('  <way id="%d">\n'%w.id+''.join('    <nd ref="%d"/>\n'%r for r in w.refs)+tg(w.tags)+'  </way>\n')
        for r in data.relations.values():
            f.write('  <relation id="%d">\n'%r.id+''.join('    <member type="%s" ref="%d" role=%s/>\n'%(m.type,m.ref,quoteattr(m.role)) for m in r.members)+tg(r.tags)+'  </relation>\n')
        f.write('</osm>\n')
