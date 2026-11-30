#!/bin/sh
set -eu
cd "$(dirname "$0")/../../.."
"${ESBUILD:-esbuild}" scripts/datasets/erpbench/worker.mjs '--banner:js=import {createRequire} from "node:module"; const require = createRequire(import.meta.url);' --bundle --format=esm --platform=node --target=node24 '--define:process.env.ERPBENCH_STATE="."' --outfile=vfsbench/suites/vendor/erpbench/worker.mjs
