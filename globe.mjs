import fs from "node:fs"
import {geoContains} from 'd3-geo'
import {feature} from 'topojson-client'
const m=JSON.parse(fs.readFileSync('node_modules/world-atlas/land-110m.json'))
let land=feature(m,m.objects.land),pts=[]
for(let lat=-65;lat<85;lat+=3)for(let lon=-180;lon<180;lon+=3/Math.cos(lat*Math.PI/180))if(geoContains(land,[lon,lat]))pts.push(Math.round(lon*10),lat*10)
fs.writeFileSync("land.json",JSON.stringify(pts))
