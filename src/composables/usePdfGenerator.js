import { nextTick } from 'vue'

export async function generatePdf(el, filename = 'oferta-tecnica.pdf') {
  const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ])

  await document.fonts.ready
  await nextTick()

  // Clone the PDF element into a hidden container appended to <body>.
  // We keep it invisible in the REAL document (visibility:hidden + off-screen)
  // but reveal it inside html2canvas's own CLONED document via onclone, so:
  //   • no scale() ancestor → no 0-size gradient canvases (createPattern crash)
  //   • position (0,0) in the clone → getBoundingClientRect returns valid coords
  //   • visibility:hidden in original → user never sees the 794px ghost element
  const captureId = `_pdf_${Date.now()}`
  const container = document.createElement('div')
  container.id = captureId
  container.style.cssText =
    'position:fixed;top:0;left:-9999px;width:794px;visibility:hidden;pointer-events:none;'
  container.appendChild(el.cloneNode(true))
  document.body.appendChild(container)

  // Give the browser a frame to register the cloned <img> srcs as complete
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))

  // Wait for any images that haven't loaded yet
  await Promise.all(
    Array.from(container.querySelectorAll('img')).map(img =>
      img.complete
        ? Promise.resolve()
        : new Promise(r => { img.onload = r; img.onerror = r }),
    ),
  )

  try {
    const pages = container.querySelectorAll('.pdf-page')
    const pdf = new jsPDF('p', 'pt', 'a4')
    const pageW = pdf.internal.pageSize.getWidth()
    const pageH = pdf.internal.pageSize.getHeight()

    for (let i = 0; i < pages.length; i++) {
      if (i > 0) pdf.addPage()

      const canvas = await html2canvas(pages[i], {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: i === 0 ? '#151b28' : '#ffffff',
        logging: false,
        width: 794,
        height: 1123,
        onclone: (clonedDoc) => {
          // In the clone, move the container to (0,0) and make it visible so
          // html2canvas finds the pages at positive viewport coordinates.
          const c = clonedDoc.getElementById(captureId)
          if (c) {
            c.style.left = '0'
            c.style.visibility = 'visible'
          }
        },
      })

      const imgData = canvas.toDataURL('image/jpeg', 0.92)
      pdf.addImage(imgData, 'JPEG', 0, 0, pageW, pageH)
    }

    pdf.save(filename)
  } finally {
    document.body.removeChild(container)
  }
}
