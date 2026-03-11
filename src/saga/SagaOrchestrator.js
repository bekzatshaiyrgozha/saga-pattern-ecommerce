/**
 * SagaOrchestrator
 *
 * Executes a sequence of saga steps. Each step must provide:
 *   - name: string
 *   - execute(context): Promise<void>  — the "do" action
 *   - compensate(context): Promise<void> — the "undo" action
 *
 * If any step throws, all previously completed steps are compensated
 * in reverse order before re-throwing the error.
 */
class SagaOrchestrator {
  constructor() {
    this.steps = [];
  }

  /**
   * Register a step in the saga.
   * @param {Object} step - { name, execute, compensate }
   * @returns {SagaOrchestrator} for chaining
   */
  addStep(step) {
    if (!step.name || typeof step.execute !== 'function' || typeof step.compensate !== 'function') {
      throw new Error('Each saga step must have a name, execute(), and compensate() method.');
    }
    this.steps.push(step);
    return this;
  }

  /**
   * Execute the saga with the provided context.
   * @param {Object} context - shared mutable context passed to every step
   * @returns {Promise<Object>} the final context on success
   */
  async execute(context = {}) {
    const completedSteps = [];

    for (const step of this.steps) {
      try {
        console.log(`[Saga] ▶  Executing step: ${step.name}`);
        await step.execute(context);
        completedSteps.push(step);
        console.log(`[Saga] ✔  Step completed: ${step.name}`);
      } catch (error) {
        console.error(`[Saga] ✖  Step failed: ${step.name} — ${error.message}`);
        context.failedStep = step.name;
        context.failureReason = error.message;

        // Compensate in reverse order
        await this._compensate(completedSteps, context);

        const sagaError = new Error(
          `Saga failed at step "${step.name}": ${error.message}`
        );
        sagaError.step = step.name;
        sagaError.context = context;
        throw sagaError;
      }
    }

    context.status = 'COMPLETED';
    return context;
  }

  /**
   * Run compensations in reverse order.
   * @param {Array} completedSteps
   * @param {Object} context
   */
  async _compensate(completedSteps, context) {
    const toCompensate = [...completedSteps].reverse();
    for (const step of toCompensate) {
      try {
        console.log(`[Saga] ↩  Compensating step: ${step.name}`);
        await step.compensate(context);
        console.log(`[Saga] ✔  Compensation done: ${step.name}`);
      } catch (compensationError) {
        // Log but continue compensating remaining steps
        console.error(
          `[Saga] ✖  Compensation failed for step "${step.name}": ${compensationError.message}`
        );
      }
    }
  }
}

module.exports = SagaOrchestrator;
