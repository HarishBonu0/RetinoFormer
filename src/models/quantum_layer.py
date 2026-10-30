"""
RetinaFormer Quantum Feature Encoding & Variational Quantum Circuit (VQC).
Uses PennyLane to implement a genuine parameterized quantum circuit (8 qubits, 4 layers)
with Angle Embedding and StronglyEntanglingLayers/RealAmplitudes ansatz.
"""

import torch
import torch.nn as nn
import pennylane as qml


class QuantumVQC(nn.Module):
    """
    Trainable Variational Quantum Circuit (VQC) integrated seamlessly with PyTorch.
    Encodes continuous features into qubit states and measures Pauli-Z expectation values.
    """

    def __init__(
        self,
        n_qubits: int = 8,
        n_layers: int = 4,
        backend: str = "default.qubit"
    ):
        super().__init__()
        self.n_qubits = n_qubits
        self.n_layers = n_layers
        self.backend = backend

        # Quantum device simulation on CPU
        self.dev = qml.device(backend, wires=n_qubits)

        # Define QNode
        @qml.qnode(self.dev, interface="torch", diff_method="backprop")
        def _circuit(inputs, weights):
            # 1. Quantum State Preparation: Angle Embedding on Y-axis
            qml.AngleEmbedding(inputs, wires=range(n_qubits), rotation="Y")

            # 2. Variational Ansatz: Parameterized single-qubit rotations and entangling CNOTs
            qml.StronglyEntanglingLayers(weights, wires=range(n_qubits))

            # 3. Measurement: Expectation value of Pauli-Z on all qubits
            return [qml.expval(qml.PauliZ(i)) for i in range(n_qubits)]

        weight_shapes = {"weights": (n_layers, n_qubits, 3)}
        self.qnn = qml.qnn.TorchLayer(_circuit, weight_shapes)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """
        Forward pass through the quantum circuit.
        Args:
            x: Input tensor of shape (B, n_qubits) with rotation angles in [-pi, pi].
        Returns:
            Quantum measurement expectation values of shape (B, n_qubits) in [-1, 1].
        """
        if x.size(-1) != self.n_qubits:
            raise ValueError(f"Expected input dimension {self.n_qubits}, got {x.size(-1)}")

        # TorchLayer handles batch execution automatically
        quantum_output = self.qnn(x)
        return quantum_output

    def get_circuit_summary(self) -> dict:
        """Returns quantum circuit metadata."""
        return {
            "n_qubits": self.n_qubits,
            "n_layers": self.n_layers,
            "backend": self.backend,
            "trainable_parameters": self.n_layers * self.n_qubits * 3,
            "entanglement": "StronglyEntanglingLayers (CNOT circular mesh)",
            "encoding": "AngleEmbedding(Y-rotation)"
        }
