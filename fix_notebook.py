import json

with open('notebooks/kaggle_ai_engine.ipynb', 'r', encoding='utf-8') as f:
    nb = json.load(f)

# Update Cell 3 to use non-gated Qwen model as default
nb['cells'][3]['source'] = [
    "# Cell 3: Choose Your Model (NON-GATED) ──────────────────\n",
    "# Using Qwen 2.5 as it is powerful and doesn't require license approval.\n",
    "MODEL_CHOICE = 'qwen-3b'\n",
    "\n",
    "MODEL_MAP = {\n",
    "    'qwen-3b':   'Qwen/Qwen2.5-3B-Instruct',\n",
    "    'qwen-1.5b': 'Qwen/Qwen2.5-1.5B-Instruct',\n",
    "}\n",
    "\n",
    "MODEL_ID = MODEL_MAP[MODEL_CHOICE]\n",
    "print(f'📦 Selected model: {MODEL_CHOICE} ({MODEL_ID})')\n"
]

# Update Cell 5 to handle Qwen prompt format
nb['cells'][5]['source'] = [
    "# Cell 5: Text Generation Function\n",
    "def generate_text(prompt: str, max_tokens: int = 2048, temperature: float = 0.7) -> str:\n",
    "    # Qwen uses standard chat template\n",
    "    messages = [{'role': 'user', 'content': prompt}]\n",
    "    text = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)\n",
    "    \n",
    "    model_inputs = tokenizer([text], return_tensors='pt').to(DEVICE)\n",
    "\n",
    "    generated_ids = model.generate(\n",
    "        **model_inputs,\n",
    "        max_new_tokens=max_tokens,\n",
    "        temperature=temperature,\n",
    "        do_sample=temperature > 0,\n",
    "        pad_token_id=tokenizer.eos_token_id\n",
    "    )\n",
    "    \n",
    "    # Extract only the newly generated tokens\n",
    "    generated_ids = [output_ids[len(input_ids):] for input_ids, output_ids in zip(model_inputs.input_ids, generated_ids)]\n",
    "    return tokenizer.batch_decode(generated_ids, skip_special_tokens=True)[0]\n",
    "\n",
    "print('Testing model...')\n",
    "test = generate_text('Say \"AI Engine Online\" in 3 words.', max_tokens=20)\n",
    "print(f'Model test: {test}')\n",
    "print('✅ Text generation ready')\n"
]

with open('notebooks/kaggle_ai_engine.ipynb', 'w', encoding='utf-8') as f:
    json.dump(nb, f, indent=1, ensure_ascii=False)

print("Notebook patched with Qwen-3B (non-gated).")
