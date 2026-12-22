题目标题： Review一下这个 LLaMA W8A8 量化算子的致命 Bug

题目描述：
我是负责推理引擎优化的架构师。最近为了在边缘设备（NVIDIA Orin）上跑 LLaMA-7B，让实习生手写了一个自定义的 W8A8（权重INT8，激活INT8）矩阵乘法（GEMM）CUDA Kernel。
目的是替代 cuBLAS，想通过极简实现来减小 binary 体积。但他提交的代码跑出来的结果完全是乱码（PPL 爆炸），而且速度比 FP16 还慢。
这是他写的量化逻辑说明和核心 CUDA 代码片段（简化版）：

1. 量化方案：
对 Weight 和 Activation 都采用 Per-Tensor Symmetric Quantization（逐张量对称量化）。
公式：Q = clip(round(X / scale), -127, 127)，其中 scale = max(abs(X)) / 127。

2. CUDA Kernel (C++) 片段：
```cpp
__global__ void w8a8_matmul_kernel(const int8_t* A, const int8_t* B, float* C,
    float scale_a, float scale_b, int N, int K) {
    // A: M x K (Row Major)
    // B: K x N (Column Major, 转置过以优化读取)
    // C: M x N

    int row = blockIdx.y * blockDim.y + threadIdx.y;
    int col = blockIdx.x * blockDim.x + threadIdx.x;

    if (row < N && col < N) {
        // 定义累加器
        int8_t sum = 0;

        for (int k = 0; k < K; ++k) {
            // 简单的点积
            int8_t a_val = A[row * K + k];
            int8_t b_val = B[col * K + k]; // B是列优先，所以这样写

            // 乘加
            sum += a_val * b_val;
        }

        // 反量化写入显存
        C[row * N + col] = (float)sum * scale_a * scale_b;
    }
}
```

请你作为 Tech Lead，指出上述方案中至少 3 个导致精度崩盘或性能低下的致命错误（Fatal Errors），并从底层原理层面解释为什么这么做不行，最后给出针对 LLaMA 架构特性的正确修正思路。

要求：
- 不要给我通用的代码优化建议（如"加注释"），只谈硬核的数学计算和 CUDA 硬件机制。
- 必须解释清楚为什么实习生的量化策略对 LLaMA 这种模型是行不通的。
- 必须指出代码中关于数据类型处理的严重数学谬误。

## Tools

Each tool is a shell command; `<command> --help` says more.

- `web-real web-search --query <string> [--max-results <integer>]`: Search the public web and return result snippets.
- `web-real web-fetch --url <string> [--timeout-seconds <integer>]`: Fetch full webpage content for a URL.
