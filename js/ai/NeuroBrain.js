// =====================================================================
// NeuroBrain.js — petit réseau de neurones TensorFlow.js (perceptron
// multicouche) utilisé par les Mimics. Inspiré de l'exemple du cours
// (voitures qui apprennent un circuit) : copy(), mutate(), predict().
// On ne l'entraîne PAS par rétropropagation : ses poids évoluent par
// neuro-évolution (sélection + copie + mutation), entre deux vagues.
// =====================================================================
class NeuroBrain {
  static available() { return typeof tf !== 'undefined'; }

  constructor(inputs = 9, hidden = [10], outputs = 3, model = null) {
    this.inputs = inputs; this.hidden = hidden; this.outputs = outputs;
    this.model = model || this.createModel();
  }

  createModel() {
    return tf.tidy(() => {
      const m = tf.sequential();
      m.add(tf.layers.dense({ units: this.hidden[0], inputShape: [this.inputs], activation: 'tanh' }));
      for (let i = 1; i < this.hidden.length; i++) m.add(tf.layers.dense({ units: this.hidden[i], activation: 'tanh' }));
      m.add(tf.layers.dense({ units: this.outputs, activation: 'tanh' }));
      return m;
    });
  }

  predict(inputs) {
    return tf.tidy(() => Array.from(this.model.predict(tf.tensor2d([inputs])).dataSync()));
  }

  copy() {
    return tf.tidy(() => {
      const b = new NeuroBrain(this.inputs, this.hidden, this.outputs);
      b.model.setWeights(this.model.getWeights().map(w => w.clone()));
      return b;
    });
  }

  // Mutation : chaque poids a une probabilité "rate" de recevoir un bruit gaussien
  mutate(rate = 0.1, amount = 0.5) {
    tf.tidy(() => {
      const mutated = this.model.getWeights().map(w => {
        const v = w.dataSync().slice();
        for (let i = 0; i < v.length; i++) if (Math.random() < rate) v[i] += randomGaussian() * amount;
        return tf.tensor(v, w.shape);
      });
      this.model.setWeights(mutated);
    });
  }

  dispose() { this.model.dispose(); }

  // Sauvegarde des poids (pour localStorage) et rechargement
  serialize() {
    return { inputs: this.inputs, hidden: this.hidden, outputs: this.outputs, weights: this.model.getWeights().map(w => ({ shape: w.shape, data: Array.from(w.dataSync()) })) };
  }

  static deserialize(o) {
    const b = new NeuroBrain(o.inputs, o.hidden, o.outputs);
    tf.tidy(() => b.model.setWeights(o.weights.map(w => tf.tensor(w.data, w.shape))));
    return b;
  }
}
