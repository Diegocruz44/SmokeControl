import os from 'os';
import app from './app';
import { config } from './config';
import pool from './config/database';

/** Retorna IPs IPv4 da máquina na rede local (Wi-Fi/Ethernet) */
const getLocalNetworkAddresses = (): string[] => {
  const addresses: string[] = [];
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const iface of interfaces ?? []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  return addresses;
};

const startServer = async () => {
  try {
    // Testa conexão com o banco antes de iniciar
    const connection = await pool.getConnection();
    console.log('✓ Conectado ao MySQL');
    connection.release();

    app.listen(config.port, '0.0.0.0', () => {
      console.log(`✓ SmokeControl API rodando em http://localhost:${config.port}`);
      const lanIps = getLocalNetworkAddresses();
      if (lanIps.length > 0) {
        console.log('  Rede Wi-Fi:');
        lanIps.forEach((ip) => console.log(`    → http://${ip}:${config.port}`));
      }
      console.log(`  Ambiente: ${config.nodeEnv}`);
    });
  } catch (error) {
    console.error('✗ Falha ao conectar ao banco de dados:', error);
    console.error('  Verifique se o MySQL está rodando e as credenciais estão corretas.');
    process.exit(1);
  }
};

startServer();
