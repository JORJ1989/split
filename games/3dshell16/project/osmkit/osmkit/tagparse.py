"""Tag value interpreters."""
import re,datetime
_MPH=1.609344
def maxspeed(v,default=None):
    if not v:return default
    v=v.strip().lower()
    if v in('none','signals','variable'):return default if v!='none' else 130
    m=re.match(r'^(\d+(?:\.\d+)?)\s*(mph|km/h|kmh|kph)?$',v)
    if m:
        x=float(m.group(1));return x*_MPH if m.group(2)=='mph' else x
    named={'walk':7,'urban':50,'rural':90,'living_street':10,'motorway':120}
    return named.get(v.split(':')[-1],default)
def length_m(v,default=None):
    if not v:return default
    v=v.strip().lower().replace(',','.')
    m=re.match(r"^(\d+(?:\.\d+)?)\s*(m|km|mi|ft|'|nmi)?(?:\s*(\d+(?:\.\d+)?)\s*(?:\"|in))?$",v)
    if not m:return default
    x=float(m.group(1));u=m.group(2) or 'm'
    f={'m':1,'km':1000,'mi':1609.344,'ft':0.3048,"'":0.3048,'nmi':1852}[u]
    x*=f
    if m.group(3):x+=float(m.group(3))*0.0254
    return x
def height(tags,levels_h=3.2,default=None):
    h=length_m(tags.get('height') or tags.get('building:height'))
    if h:return h
    lv=number(tags.get('building:levels'))
    if lv:return lv*levels_h+(1.5 if tags.get('roof:shape') not in(None,'flat') else 0)
    return default
def min_height(tags):
    return length_m(tags.get('min_height') or tags.get('building:min_height'),0) or (number(tags.get('building:min_level'),0)*3.2)
def number(v,default=None):
    try:return float(str(v).replace(',','.').split()[0])
    except Exception:return default
def lanes(tags):
    n=number(tags.get('lanes'));f=number(tags.get('lanes:forward'));b=number(tags.get('lanes:backward'))
    return {'total':int(n) if n else None,'forward':int(f) if f is not None else None,'backward':int(b) if b is not None else None}
def oneway(tags):
    v=tags.get('oneway')
    if v in('yes','true','1'):return 1
    if v in('-1','reverse'):return -1
    if tags.get('junction') in('roundabout','circular') or tags.get('highway') in('motorway','motorway_link'):return 1 if v!='no' else 0
    return 0
def road_width(tags):
    w=length_m(tags.get('width'))
    if w:return w
    ln=lanes(tags)['total']
    base={'motorway':3.7,'trunk':3.6,'primary':3.5,'secondary':3.4,'tertiary':3.2,'residential':3.0,'service':2.6,'living_street':3.0,'unclassified':3.0,'track':2.5,'footway':1.5,'path':1.0,'cycleway':2.0,'steps':1.5,'pedestrian':4}
    b=base.get(tags.get('highway','').replace('_link',''),3.0)
    if ln:return ln*b
    if tags.get('highway') in('motorway','trunk'):return 2*b*(1 if oneway(tags) else 2)
    return b*(1 if oneway(tags) else 2)
DEFAULT_SPEED={'motorway':105,'trunk':90,'primary':80,'secondary':65,'tertiary':55,'unclassified':50,'residential':40,'living_street':15,'service':20,'track':20,'motorway_link':60,'trunk_link':55,'primary_link':50,'secondary_link':45,'tertiary_link':40}
def road_speed(tags):
    return maxspeed(tags.get('maxspeed'),DEFAULT_SPEED.get(tags.get('highway'),30))
def colour(v):
    if not v:return None
    n={'red':'#ff0000','green':'#008000','blue':'#0000ff','white':'#ffffff','black':'#000000','yellow':'#ffff00','gray':'#808080','grey':'#808080','brown':'#a52a2a','orange':'#ffa500','beige':'#f5f5dc','pink':'#ffc0cb','purple':'#800080','cyan':'#00ffff','silver':'#c0c0c0','gold':'#ffd700','maroon':'#800000','navy':'#000080','tan':'#d2b48c','darkgray':'#a9a9a9','lightgray':'#d3d3d3'}
    v=v.strip().lower()
    if re.match(r'^#[0-9a-f]{3}$',v):return '#'+''.join(c*2 for c in v[1:])
    if re.match(r'^#[0-9a-f]{6}$',v):return v
    return n.get(v)
def rgb(hexs):h=hexs.lstrip('#');return tuple(int(h[i:i+2],16) for i in(0,2,4))
def levels(v):
    if not v:return []
    out=[]
    for p in str(v).split(';'):
        if '-' in p[1:]:
            a,b=p.rsplit('-',1) if p[0]!='-' else (p,p)
            try:out+=list(range(int(float(a)),int(float(b))+1))
            except Exception:pass
        else:
            try:out.append(int(float(p)))
            except Exception:pass
    return out
def elevation(tags):return length_m(tags.get('ele'))
def address(tags):
    g=lambda k:tags.get('addr:'+k)
    if tags.get('addr:full'):return tags['addr:full']
    l1=' '.join(x for x in (g('housenumber'),g('street')) if x)
    l2=' '.join(x for x in (g('city'),g('state'),g('postcode')) if x)
    return ', '.join(x for x in (g('unit') and 'Unit '+g('unit'),l1,l2) if x)
def phone(v):
    if not v:return None
    d=re.sub(r'[^\d+]','',v.split(';')[0])
    if len(d)==10:return '+1'+d
    if len(d)==11 and d[0]=='1':return '+'+d
    return d or None
def website(tags):
    for k in('website','contact:website','url','contact:url'):
        if tags.get(k):
            u=tags[k].strip();return u if re.match(r'^https?://',u) else 'https://'+u
def name(tags,lang='en'):
    return tags.get('name:'+lang) or tags.get('name') or tags.get('official_name') or tags.get('alt_name') or tags.get('brand') or tags.get('ref')
def wikipedia_url(tags):
    w=tags.get('wikipedia')
    if w and ':' in w:l,t=w.split(':',1);return 'https://%s.wikipedia.org/wiki/%s'%(l,t.replace(' ','_'))
    if tags.get('wikidata'):return 'https://www.wikidata.org/wiki/'+tags['wikidata']
def population(tags):
    v=tags.get('population');
    try:return int(str(v).replace(',','').replace(' ',''))
    except Exception:return None
def yes(v):return v in('yes','true','1','designated','permissive')
def access_flags(tags):
    """foot/bicycle/motor_vehicle/wheelchair access estimates."""
    h=tags.get('highway','');a=tags.get('access')
    f={'foot':h not in('motorway','motorway_link','trunk') ,'bicycle':h not in('motorway','motorway_link','steps'),'motor':h not in('footway','path','cycleway','steps','pedestrian','bridleway','corridor','track') and h!='',}
    for k,t in(('foot','foot'),('bicycle','bicycle'),('motor','motor_vehicle')):
        v=tags.get(t,a)
        if v in('no','private'):f[k]=False
        elif v in('yes','designated','permissive'):f[k]=True
    if tags.get('sidewalk') in('both','left','right','yes'):f['foot']=True
    f['wheelchair']={'yes':True,'limited':None,'no':False}.get(tags.get('wheelchair'),None)
    return f
_DAYS=['mo','tu','we','th','fr','sa','su']
def opening_hours(v):
    """Parses common opening_hours into {weekday: [(open_min,close_min)]}; returns None if unparseable."""
    if not v:return None
    v=v.strip()
    if v=='24/7':return {d:[(0,1440)] for d in range(7)}
    res={d:[] for d in range(7)}
    for rule in re.split(r'\s*;\s*',v):
        m=re.match(r'^((?:[A-Za-z]{2}(?:\s*-\s*[A-Za-z]{2})?\s*,?\s*)+)?\s*(off|closed|\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}(?:\s*,\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})*)\s*$',rule,re.I)
        if not m:return None
        days=set();ds=m.group(1)
        if ds:
            for p in re.split(r'\s*,\s*',ds.strip().strip(',')):
                if '-' in p:
                    a,b=[x.strip().lower() for x in p.split('-')]
                    if a not in _DAYS or b not in _DAYS:return None
                    i,j=_DAYS.index(a),_DAYS.index(b);days|= set(range(i,j+1)) if i<=j else set(list(range(i,7))+list(range(0,j+1)))
                elif p.strip().lower() in _DAYS:days.add(_DAYS.index(p.strip().lower()))
                else:return None
        else:days=set(range(7))
        if m.group(2).lower() in('off','closed'):
            for d in days:res[d]=[]
        else:
            spans=[]
            for a in re.finditer(r'(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})',m.group(2)):
                o=int(a.group(1))*60+int(a.group(2));c=int(a.group(3))*60+int(a.group(4));spans.append((o,c if c>o else c+1440))
            for d in days:res[d]=spans
    return res
def is_open(v,when=None):
    oh=opening_hours(v)
    if oh is None:return None
    when=when or datetime.datetime.now();m=when.hour*60+when.minute;d=when.weekday()
    if any(a<=m<b for a,b in oh[d]):return True
    return any(a<=m+1440<b for a,b in oh[(d-1)%7])
def fee(tags):return {'yes':True,'no':False}.get(tags.get('fee'))
def capacity(tags):return number(tags.get('capacity'))
def direction(v):
    if v is None:return None
    n={'N':0,'NNE':22.5,'NE':45,'ENE':67.5,'E':90,'ESE':112.5,'SE':135,'SSE':157.5,'S':180,'SSW':202.5,'SW':225,'WSW':247.5,'W':270,'WNW':292.5,'NW':315,'NNW':337.5,'forward':None,'backward':None}
    if v.upper() in n:return n[v.upper()]
    return number(v)
def roof(tags):
    return {'shape':tags.get('roof:shape','flat'),'height':length_m(tags.get('roof:height')),'levels':number(tags.get('roof:levels')),'colour':colour(tags.get('roof:colour')),'material':tags.get('roof:material')}
def building_colour(tags):return colour(tags.get('building:colour') or tags.get('colour')) 
