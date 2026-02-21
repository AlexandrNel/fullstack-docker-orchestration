import { Injectable } from '@nestjs/common';
import Docker from 'dockerode';

interface DockerodeError {
  message: string;
  statusCode: number;
  json?: any;
  reason?: string;
}

function isDockerodeError(err: unknown): err is DockerodeError {
  return typeof err === 'object' && err !== null && 'statusCode' in err;
}

@Injectable()
export class AppService {
  private docker = new Docker();
  private containerName = 'dynamic-node-container';
  getHello(): string {
    return 'Hello World!';
  }

  async upContainer() {
    const container = this.docker.getContainer(this.containerName);

    try {
      const data = await container.inspect();
      if (data.State.Running) {
        return { message: 'Container is already running' };
      }
      await container.start();
      return { message: 'Existing container started' };
    } catch (error) {
      if (isDockerodeError(error) && error.statusCode === 404) {
        const newContainer = await this.docker.createContainer({
          Image: 'node:alpine',
          Cmd: [
            'node',
            '-e',
            'console.log("Hello!"); setInterval(() => {}, 1000);',
          ],
          name: this.containerName,
        });
        await newContainer.start();
        return { message: 'New container created and started' };
      }
      throw error;
    }
  }
  async downContainer() {
    const container = this.docker.getContainer(this.containerName);
    try {
      const data = await container.inspect();
      if (data) {
        if (data.State.Running) {
          await container.stop();
          return { message: 'Container is down!' };
        }
        if (data.State.Status === 'exited') {
          return { message: 'Container is already down!' };
        }
      } else {
        return { message: 'Container is not found' };
      }
    } catch (error: unknown) {
      if (isDockerodeError(error) && error?.statusCode === 404) {
        return { message: 'No such container' };
      }
      throw error;
    }
  }
}
