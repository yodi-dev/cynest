import { beforeEach, describe, expect, it } from 'vitest'
import { useCart } from '../src/composables/useCart'

describe('useCart', () => {
  const cart = useCart()

  beforeEach(() => {
    cart.clear()
  })

  it('adds, merges same product+notes, updates qty respecting minQty, and computes totals', () => {
    cart.add({
      productId: 'p1',
      slug: 'ganci-akrilik',
      name: 'Ganci Akrilik',
      image: 'products/seed/ganci-akrilik.webp',
      quantity: 10,
      notes: 'ring gold',
      priceMin: 6000,
      priceMax: 10000,
      minQty: 1,
    })
    cart.add({
      productId: 'p1',
      slug: 'ganci-akrilik',
      name: 'Ganci Akrilik',
      image: 'products/seed/ganci-akrilik.webp',
      quantity: 5,
      notes: 'ring gold',
      priceMin: 6000,
      priceMax: 10000,
      minQty: 1,
    })
    cart.add({
      productId: 'p2',
      slug: 'medali',
      name: 'Medali Kayu',
      image: null,
      quantity: 10,
      notes: '',
      priceMin: 20000,
      priceMax: null,
      minQty: 10,
    })

    expect(cart.count.value).toBe(2)
    expect(cart.totalQty.value).toBe(25)
    expect(cart.estMin.value).toBe(15 * 6000 + 10 * 20000)
    expect(cart.estMax.value).toBe(15 * 10000 + 10 * 20000)

    cart.setQty(1, 3) // below minQty 10
    expect(cart.items.value[1].quantity).toBe(10)

    cart.remove(0)
    expect(cart.count.value).toBe(1)
  })
})
