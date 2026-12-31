set -e
R=/foss/designs/nishkam_375/stabuild; W=${W:-/tmp/nishkam_379_sta}; mkdir -p $W/flexinc; cd $W
# emsdk 3.1.74 inside the container; OpenSTA from its own repository, because CMake stamps the commit from .git (an unpacked archive gives GITDIR-NOTFOUND).
[ -d emsdk ] || git clone -q --depth 1 https://github.com/emscripten-core/emsdk.git
[ -d emsdk/upstream/emscripten ] || (cd emsdk && ./emsdk install 3.1.74 && ./emsdk activate 3.1.74)
source $W/emsdk/emsdk_env.sh >/dev/null 2>&1
SHA=defec0bda32fe6c95074e8da417cb56e344874b5
if [ ! -d sta-wx/.git ]; then git init -q sta-wx && git -C sta-wx fetch -q --depth 1 https://github.com/parallaxsw/OpenSTA $SHA && git -C sta-wx checkout -q --detach FETCH_HEAD; fi
[ -d tcl ] || cp -r $R/src/tcl-core-8-6-14 tcl
[ -d cudd ] || cp -r $R/src/cudd-d47718f cudd
cp /usr/include/FlexLexer.h flexinc/
cp $R/src/opensta/defec0b/main_wasm.cc sta-wx/
# Tcl 8.6.14 static, no threads
if [ ! -f tcl-i/lib/libtcl8.6.a ]; then
  mkdir -p tcl-b && cd tcl-b
  emconfigure ../tcl/unix/configure --prefix=$W/tcl-i --disable-shared --disable-threads --disable-load CFLAGS=-O2
  emmake make -j4 libtcl8.6.a
  mkdir -p $W/tcl-i/lib $W/tcl-i/include && cp libtcl8.6.a $W/tcl-i/lib/ && cp ../tcl/generic/tcl.h ../tcl/generic/tclDecls.h ../tcl/generic/tclPlatDecls.h $W/tcl-i/include/
  cd $W
fi
mkdir -p rt/tcl8.6; for f in init auto package tm word; do cp tcl/library/$f.tcl rt/tcl8.6/; done; cp tcl/library/tclIndex rt/tcl8.6/
if [ ! -f cudd-i/lib/libcudd.a ]; then
  cd cudd; touch aclocal.m4 configure Makefile.in config.h.in; cd ..; mkdir -p cudd-b && cd cudd-b
  emconfigure ../cudd/configure --prefix=$W/cudd-i --disable-shared --disable-dddmp --disable-obj CFLAGS=-O2
  emmake make -j4 && emmake make install; cd $W
fi
embuilder build zlib
SYS=$EMSDK/upstream/emscripten/cache/sysroot
mkdir -p sta-wx/build && cd sta-wx/build
EX="-O2 -DNDEBUG -fwasm-exceptions"
[ -f Makefile ] || emcmake cmake .. -DBUILD_TESTS=OFF -DCMAKE_BUILD_TYPE=RelWithDebInfo "-DCMAKE_CXX_FLAGS_RELWITHDEBINFO=$EX" "-DCMAKE_C_FLAGS_RELWITHDEBINFO=-O2 -DNDEBUG" -DUSE_TCL_READLINE=OFF -DCUDD_DIR=$W/cudd-i -DTCL_LIBRARY=$W/tcl-i/lib/libtcl8.6.a -DTCL_INCLUDE_PATH=$W/tcl-i/include -DTCL_HEADER=$W/tcl-i/include/tcl.h -DFLEX_INCLUDE_DIR=$W/flexinc -DEigen3_DIR=/opt/or-tools/share/eigen3/cmake -DZLIB_LIBRARY=$SYS/lib/wasm32-emscripten/libz.a -DZLIB_INCLUDE_DIR=$SYS/include -DCMAKE_FIND_ROOT_PATH_MODE_PACKAGE=BOTH -DCMAKE_FIND_ROOT_PATH_MODE_LIBRARY=BOTH -DCMAKE_FIND_ROOT_PATH_MODE_INCLUDE=BOTH
grep -rq "$SHA" . --include=StaConfig.hh || { echo "commit not stamped"; exit 1; }
emmake make -j4 OpenSTA sta_swig
em++ -O2 -std=c++20 -fwasm-exceptions @CMakeFiles/OpenSTA.dir/includes_CXX.rsp ../main_wasm.cc -c -o main_wasm.o
SWIGLIB=$(find . -name 'sta_swig.a' | head -1); STALIB=$(find . .. -name libOpenSTA.a | head -1)
em++ -O2 -fwasm-exceptions main_wasm.o $SWIGLIB $STALIB $W/tcl-i/lib/libtcl8.6.a $W/cudd-i/lib/libcudd.a -sUSE_ZLIB=1 -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=createSta -sINVOKE_RUN=0 -sEXIT_RUNTIME=1 -sALLOW_MEMORY_GROWTH=1 -sSTACK_SIZE=5242880 -sEMULATE_FUNCTION_POINTER_CASTS=1 -sBINARYEN_EXTRA_PASSES=--pass-arg=max-func-params@64 -sEXPORTED_RUNTIME_METHODS=FS,callMain -sENVIRONMENT=node,web,worker --embed-file $W/rt/tcl8.6@/tcl8.6 -o sta.js
O=/foss/designs/nishkam_379/stabuild; mkdir -p $O && cp sta.js sta.wasm $O/
echo BUILT
