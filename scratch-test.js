async function testLogin() {
  const pageRes = await fetch('http://localhost:3000/login');
  const html = await pageRes.text();
  
  const match = html.match(/name="(\$ACTION_ID_[^"]+)"/);
  if (!match) {
    console.error("No se encontró ACTION_ID");
    return;
  }
  
  const actionId = match[1];
  console.log("Action ID:", actionId);
  
  const formData = new FormData();
  formData.append('email', 'admin@nutrisana.com');
  formData.append('rol', 'ADMIN');
  formData.append(actionId, ''); // El valor del campo oculto suele ir vacío
  
  const loginRes = await fetch('http://localhost:3000/login', {
    method: 'POST',
    body: formData,
    redirect: 'manual' // Para no seguir la redirección y poder leer los headers
  });
  
  console.log("Status:", loginRes.status);
  console.log("Set-Cookie:", loginRes.headers.get('set-cookie'));
}

testLogin();
