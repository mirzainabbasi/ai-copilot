const axios = require('axios');
const fs = require('fs');
const path = require('path');
const os = require('os');
const FormData = require('form-data');
const config = require('../config');

class PythonClient {
  constructor() {
    this.client = axios.create({
      baseURL: config.pythonMicroserviceUrl,
      timeout: 60000,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async generateCAD(params, script = '', modelId = '') {
    try {
      const { data } = await this.client.post('/generate', { params, script, modelId: modelId || undefined });
      return data;
    } catch (error) {
      const message = error.response?.data?.error || error.message;
      throw new Error(`Python microservice CAD generation failed: ${message}`);
    }
  }

  async validate(params) {
    try {
      const { data } = await this.client.post('/validate', { params });
      return data;
    } catch (error) {
      const message = error.response?.data?.error || error.message;
      throw new Error(`Python microservice validation failed: ${message}`);
    }
  }

  async simulate(params, simulationType, loads, constraints) {
    try {
      const { data } = await this.client.post('/simulate', {
        params,
        simulationType,
        loads,
        constraints,
      });
      return data;
    } catch (error) {
      const message = error.response?.data?.error || error.message;
      throw new Error(`Python microservice simulation failed: ${message}`);
    }
  }

  async reverseEngineer(fileBuffer, filename) {
    try {
      const form = new FormData();
      form.append('file', fileBuffer, { filename, contentType: 'application/octet-stream' });
      const { data } = await this.client.post('/reverse-engineer', form, {
        headers: form.getHeaders(),
        timeout: 120000,
      });
      return data;
    } catch (error) {
      const message = error.response?.data?.error || error.message;
      throw new Error(`Python microservice reverse engineering failed: ${message}`);
    }
  }

  async health() {
    const { data } = await this.client.get('/health');
    return data;
  }
}

module.exports = new PythonClient();
