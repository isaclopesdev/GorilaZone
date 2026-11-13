import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
afterEach(cleanup)
// JSDOM does not implement native modal behavior. Keyboard trapping and visual
// layout must also be checked in a real browser (see docs/INTERFACE_REVIEW.md).
HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
