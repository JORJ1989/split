"""osmkit — dependency-free OpenStreetMap toolkit (PBF/XML reader, feature catalogue, geometry, routing, exporters)."""
from .model import Node,Way,Relation,Member,Meta,OSMData
from .pbf import PBF
from .xmlio import read_xml,write_xml
from .load import load,load_iter,tag_filter
from .features import Feature,extract,find,by_category
from .taxonomy import CATALOG,classify,primary,search
from .graph import Graph
from .index import GridIndex
from . import geom,tagparse,export,stats,assemble
__version__='1.0'
