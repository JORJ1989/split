from collections import Counter
from . import taxonomy as tx
def tag_histogram(elements,top=30):
    c=Counter()
    for e in elements:
        for k in e.tags:c[k]+=1
    return c.most_common(top)
def feature_histogram(features):
    c=Counter()
    for f in features:
        for t in f.ftypes:c[t.id]+=1
    return c
def category_histogram(features):
    c=Counter()
    for f in features:
        for t in {x.category for x in f.ftypes}:c[t]+=1
    return c
def top_values(elements,key,n=20):
    c=Counter()
    for e in elements:
        v=e.tags.get(key)
        if v:
            for x in v.split(';'):c[x.strip()]+=1
    return c.most_common(n)
def users(elements,n=20):
    c=Counter(e.meta.user for e in elements if e.meta);return c.most_common(n)
def edit_years(elements):
    import datetime
    c=Counter(datetime.datetime.utcfromtimestamp(e.meta.timestamp).year for e in elements if e.meta and e.meta.timestamp);return sorted(c.items())
