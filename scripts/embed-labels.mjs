// Precalcula embeddings de texto CLIP para las etiquetas, así el navegador
// solo descarga el modelo de visión. Uso: node scripts/embed-labels.mjs
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers'
import { writeFileSync } from 'node:fs'

const MODEL = 'Xenova/clip-vit-base-patch32'

const PROMPTS = {
  category: {
    top: ['a photo of a shirt', 'a photo of a t-shirt', 'a photo of a blouse', 'a photo of a sweater', 'a photo of a polo shirt', 'a photo of a tank top'],
    bottom: ['a photo of pants', 'a photo of jeans', 'a photo of shorts', 'a photo of a skirt', 'a photo of trousers'],
    shoes: ['a photo of sneakers', 'a photo of shoes', 'a photo of boots', 'a photo of sandals', 'a photo of high heels'],
    outerwear: ['a photo of a jacket', 'a photo of a coat', 'a photo of a blazer', 'a photo of a denim jacket', 'a photo of a cardigan'],
    dress: ['a photo of a dress', 'a photo of a jumpsuit', 'a photo of a long gown'],
  },
  style: {
    casual: ['casual everyday clothing', 'relaxed casual outfit'],
    formal: ['formal elegant office clothing', 'formal business attire'],
    deportivo: ['sportswear athletic gym clothing', 'running sports clothing'],
    playa: ['beach summer vacation clothing', 'light summer beachwear'],
    noche: ['night out party clothing', 'elegant evening clubbing outfit'],
  },
}

const tokenizer = await AutoTokenizer.from_pretrained(MODEL)
const model = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: 'q8' })

const out = {}
for (const [group, labels] of Object.entries(PROMPTS)) {
  out[group] = {}
  for (const [label, prompts] of Object.entries(labels)) {
    const inputs = tokenizer(prompts, { padding: true, truncation: true })
    const { text_embeds } = await model(inputs)
    const dim = text_embeds.dims[1]
    const data = text_embeds.data
    out[group][label] = prompts.map((_, i) => {
      const v = Array.from(data.slice(i * dim, (i + 1) * dim))
      const n = Math.hypot(...v)
      return v.map((x) => Math.round((x / n) * 1e4) / 1e4)
    })
  }
}
writeFileSync(new URL('../src/lib/labelEmbeddings.json', import.meta.url), JSON.stringify(out))
console.log('OK')
