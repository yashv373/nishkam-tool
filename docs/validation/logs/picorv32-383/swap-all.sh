#!/bin/bash
cd /foss/designs/nishkam_383/swap2x2; python3 excl.py; N=/foss/designs/nishkam_native/6f3f28c/run.sh
bash paths.sh & bash one.sh ll_stock config.json & bash one.sh ll_list config-list.json & wait
bash one.sh new_stock config.json $N & bash one.sh new_list config-list.json $N & wait
