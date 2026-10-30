"""
Unit tests for RetinaFormer quantum computing & VQC module.
"""

import unittest
import torch
from src.models.quantum_layer import QuantumVQC


class TestQuantumVQC(unittest.TestCase):

    def setUp(self):
        self.n_qubits = 8
        self.n_layers = 2
        self.vqc = QuantumVQC(n_qubits=self.n_qubits, n_layers=self.n_layers)

    def test_vqc_forward_shape(self):
        batch_size = 2
        dummy_angles = torch.randn(batch_size, self.n_qubits)
        out = self.vqc(dummy_angles)
        self.assertEqual(out.shape, (batch_size, self.n_qubits))
        # Pauli-Z expectation values are strictly bounded in [-1, 1]
        self.assertTrue((out >= -1.01).all() and (out <= 1.01).all())

    def test_vqc_backward_gradient(self):
        dummy_angles = torch.randn(1, self.n_qubits)
        out = self.vqc(dummy_angles)
        loss = out.sum()
        loss.backward()
        self.assertIsNotNone(self.vqc.qnn.weights.grad)
        self.assertEqual(self.vqc.qnn.weights.grad.shape, (self.n_layers, self.n_qubits, 3))

    def test_circuit_summary(self):
        summary = self.vqc.get_circuit_summary()
        self.assertEqual(summary["n_qubits"], self.n_qubits)
        self.assertEqual(summary["trainable_parameters"], self.n_layers * self.n_qubits * 3)


if __name__ == "__main__":
    unittest.main()
