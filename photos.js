// Shrinks large photos in the browser before upload
document.addEventListener('change', async e => {
 const input = e.target;
 if (!input.matches('input[type=file][name=photo]')) return;
 const file = input.files[0];
 if (!file || file.size <= 500 * 1024) return;
 const button = input.form.querySelector('button:not([type=button])');
 button.disabled = true;
 try {
  const img = await createImageBitmap(file, {imageOrientation: 'from-image'});
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.82));
  if (!blob) throw new Error('no image');
  const list = new DataTransfer();
  list.items.add(new File([blob], 'photo.jpg', {type: 'image/jpeg'}));
  input.files = list.files;
 } catch (err) {
  input.value = '';
  document.getElementById('msg').textContent = 'That photo could not be read. Try a JPG or PNG.';
 } finally {
  button.disabled = false;
 }
}, true);
