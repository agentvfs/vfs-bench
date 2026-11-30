#!/bin/sh
set -eu
cd "$(dirname "$0")/../../.."
"${ESBUILD:-esbuild}" scripts/datasets/enterpriseops/worker.mjs '--banner:js=import {createRequire} from "node:module"; const require = createRequire(import.meta.url);' --bundle --format=esm --platform=node --target=node24 --loader:.sql=text --outfile=vfsbench/suites/vendor/enterpriseops/worker.mjs
