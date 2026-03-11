const SagaOrchestrator = require('../../src/saga/SagaOrchestrator');

describe('SagaOrchestrator', () => {
  const makeStep = (name, shouldFail = false) => {
    const log = [];
    const step = {
      name,
      execute: jest.fn(async (ctx) => {
        log.push(`execute:${name}`);
        ctx[`${name}_done`] = true;
        if (shouldFail) throw new Error(`${name} intentionally failed`);
      }),
      compensate: jest.fn(async (ctx) => {
        log.push(`compensate:${name}`);
        ctx[`${name}_compensated`] = true;
      }),
      _log: log,
    };
    return step;
  };

  test('executes all steps in order on success', async () => {
    const s1 = makeStep('Step1');
    const s2 = makeStep('Step2');
    const s3 = makeStep('Step3');

    const saga = new SagaOrchestrator();
    saga.addStep(s1).addStep(s2).addStep(s3);

    const ctx = await saga.execute({});

    expect(s1.execute).toHaveBeenCalledTimes(1);
    expect(s2.execute).toHaveBeenCalledTimes(1);
    expect(s3.execute).toHaveBeenCalledTimes(1);
    expect(ctx.status).toBe('COMPLETED');
    expect(ctx.Step1_done).toBe(true);
    expect(ctx.Step2_done).toBe(true);
    expect(ctx.Step3_done).toBe(true);
  });

  test('compensates completed steps in reverse order when a step fails', async () => {
    const executionOrder = [];
    const compensationOrder = [];

    const step1 = {
      name: 'S1',
      execute: jest.fn(async () => { executionOrder.push('S1'); }),
      compensate: jest.fn(async () => { compensationOrder.push('S1'); }),
    };
    const step2 = {
      name: 'S2',
      execute: jest.fn(async () => { executionOrder.push('S2'); }),
      compensate: jest.fn(async () => { compensationOrder.push('S2'); }),
    };
    const step3 = {
      name: 'S3',
      execute: jest.fn(async () => { throw new Error('S3 boom'); }),
      compensate: jest.fn(async () => { compensationOrder.push('S3'); }),
    };

    const saga = new SagaOrchestrator();
    saga.addStep(step1).addStep(step2).addStep(step3);

    await expect(saga.execute({})).rejects.toThrow('Saga failed at step "S3"');

    expect(step3.compensate).not.toHaveBeenCalled();

    expect(compensationOrder).toEqual(['S2', 'S1']);
  });

  test('throws when a step definition is invalid', () => {
    const saga = new SagaOrchestrator();
    expect(() => saga.addStep({ name: 'bad' })).toThrow();
  });

  test('sets failedStep and failureReason on context', async () => {
    const saga = new SagaOrchestrator();
    saga.addStep({
      name: 'Boom',
      execute: async () => { throw new Error('kaboom'); },
      compensate: async () => {},
    });

    let caughtError;
    try {
      await saga.execute({});
    } catch (e) {
      caughtError = e;
    }

    expect(caughtError.context.failedStep).toBe('Boom');
    expect(caughtError.context.failureReason).toBe('kaboom');
  });
});
