# NetCraft · Dense network inspector

How much does one hidden layer cost? Enter a chain of widths to see its connections, parameter count and memory footprint. Malformed input gets a diagnostic at the offending column.

![Four inputs, hidden layers of eight and six units, and two outputs. There are 108 parameters.](network.svg)

## Try it

Open [index.html](index.html) locally with [shape.js](shape.js) in the same folder. Change the first hidden width from 8 to 16. Both adjacent layers grow, adding 88 parameters in total. Select **Try a syntax error** to see how the parser locates a missing width.

The same code runs from the command line with Node.js 18 or newer, without installing packages.

```sh
node shape.js "4 -> 8 -> 6 -> 2"
node shape.js --svg "6 -> 3 -> 6" > bottleneck.svg
node --test shape.test.js
```

## Reading the result

A dense layer with *m* inputs and *n* outputs has *m × n* weights and *n* biases. The inspector counts one multiply–accumulate per weight for a single example. Each FP32 parameter takes four bytes.

| Layer | Weights | Biases | Parameters |
|---|---:|---:|---:|
| 4 → 8 | 32 | 8 | 40 |
| 8 → 6 | 48 | 6 | 54 |
| 6 → 2 | 12 | 2 | 14 |
| **Total** | **92** | **16** | **108** |

The example needs **432 bytes** for stored parameters. Activations, bias additions, optimizer state and runtime overhead fall outside these estimates. The diagram caps each column at eight dots. Calculations use full widths.

## Project context

The original NetCraft coursework used Flex and Bison to parse neural network descriptions for classification and regression. This public companion uses independent JavaScript code and a deliberately small notation. It demonstrates token recognition, validation and a calculation over the parsed widths. The course grammar, submission and training pipeline stay private.

The input accepts two to eight integer widths from 1 to 65,536 separated by `->`, with optional whitespace. The 160-character limit and capped drawing size keep rendering predictable. The tests also verify that the example diagram stays synchronized with the command-line tool.
