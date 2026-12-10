"""Adapt quantized ConvInteger to float arithmetic supported by ORT Web WASM.
Preserves quantized inputs/weights, zero-point subtraction and downstream scales.
Floating-point accumulation can introduce small rounding differences.
Input is OpenVoiceOS revision 2c70344b81e8e0ef3f20a8fcc556e399bd5e6e16.
"""
import sys
import onnx
from onnx import helper, TensorProto
m=onnx.load(sys.argv[1],load_external_data=False)
nodes=[];changed=[]
for n in m.graph.node:
 if n.op_type!='ConvInteger':nodes.append(n);continue
 changed.extend(n.output)
 prefix=n.name+'_wasm';ins=[]
 for i in range(2):
  f=prefix+f'_float_{i}';z=prefix+f'_zero_{i}';v=prefix+f'_centered_{i}'
  nodes.append(helper.make_node('Cast',[n.input[i]],[f],to=TensorProto.FLOAT))
  nodes.append(helper.make_node('Cast',[n.input[i+2]],[z],to=TensorProto.FLOAT))
  nodes.append(helper.make_node('Sub',[f,z],[v]));ins.append(v)
 replacement=helper.make_node('Conv',ins,list(n.output),name=prefix)
 replacement.attribute.extend(n.attribute);nodes.append(replacement)
m.graph.ClearField('node');m.graph.node.extend(nodes)
for v in m.graph.value_info:
 if v.name in changed:v.type.tensor_type.elem_type=TensorProto.FLOAT
onnx.save(m,sys.argv[2]);print('Adapted',len(changed),'ConvInteger nodes')
